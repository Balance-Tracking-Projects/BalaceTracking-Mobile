const fs = require("fs");
const path = require("path");
const {
	withAndroidManifest,
	withAppBuildGradle,
	withDangerousMod,
} = require("expo/config-plugins");

const WORK_RUNTIME_DEPENDENCY =
	'implementation("androidx.work:work-runtime-ktx:2.8.1")';
const EXPO_NOTIFICATIONS_SERVICE =
	"expo.modules.notifications.service.NotificationsService";
const BALANCIO_NOTIFICATIONS_SERVICE_REL =
	".notifications.BalancioNotificationsService";
const SCHEDULE_EXACT_ALARM_PERMISSION =
	"android.permission.SCHEDULE_EXACT_ALARM";

function buildBalancioNotificationsServiceKt(packageName) {
	return `package ${packageName}.notifications

import android.content.Context
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.interfaces.SchedulingDelegate

class BalancioNotificationsService : NotificationsService() {
  override fun getSchedulingDelegate(context: Context): SchedulingDelegate {
    return BalancioSchedulingDelegate(context)
  }
}
`;
}

function buildScheduledNotificationWorkerKt(packageName) {
	return `package ${packageName}.notifications

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

class ScheduledNotificationWorker(
  context: Context,
  params: WorkerParameters
) : Worker(context, params) {
  companion object {
    const val KEY_IDENTIFIER = "identifier"
  }

  override fun doWork(): Result {
    val identifier = inputData.getString(KEY_IDENTIFIER) ?: return Result.success()
    BalancioSchedulingDelegate(applicationContext).triggerNotification(identifier)
    return Result.success()
  }
}
`;
}

function buildBalancioSchedulingDelegateKt(packageName) {
	return `package ${packageName}.notifications

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import android.util.Log
import androidx.core.app.AlarmManagerCompat
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.workDataOf
import expo.modules.notifications.notifications.interfaces.SchedulableNotificationTrigger
import expo.modules.notifications.notifications.model.Notification
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.ChannelAwareTrigger
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.SharedPreferencesNotificationsStore
import expo.modules.notifications.service.interfaces.SchedulingDelegate
import java.io.IOException
import java.io.InvalidClassException
import java.util.concurrent.TimeUnit

class BalancioSchedulingDelegate(
  protected val context: Context
) : SchedulingDelegate {
  private val store = SharedPreferencesNotificationsStore(context)
  private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  companion object {
    private val triggerLock = Any()
    private const val TAG = "BalancioNotifications"
    private const val WORK_TAG = "balancio-scheduled-notifications"
    private const val WORK_NAME_PREFIX = "balancio-notif-"
    private const val EARLY_TRIGGER_TOLERANCE_MS = 60_000L
    private const val OVERDUE_DELIVERY_WINDOW_MS = 12L * 60L * 60L * 1000L
  }

  private fun workName(identifier: String): String = "$WORK_NAME_PREFIX$identifier"

  override fun setupScheduledNotifications() {
    store.allNotificationRequests.forEach { request ->
      try {
        val trigger = request.trigger
        if (trigger is DateTrigger) {
          val now = System.currentTimeMillis()
          val triggerTs = trigger.timestamp
          if (triggerTs <= now) {
            if (now - triggerTs <= OVERDUE_DELIVERY_WINDOW_MS) {
              triggerNotification(request.identifier)
            } else {
              removeScheduledNotifications(listOf(request.identifier))
            }
          } else {
            scheduleNotification(request)
          }
        } else {
          scheduleNotification(request)
        }
      } catch (e: Exception) {
        Log.w(TAG, "Notification \${request.identifier} could not be setup: \${e.message}", e)
      }
    }
  }

  override fun getAllScheduledNotifications(): Collection<NotificationRequest> =
    store.allNotificationRequests

  override fun getScheduledNotification(identifier: String): NotificationRequest? = try {
    store.getNotificationRequest(identifier)
  } catch (_: IOException) {
    null
  } catch (_: ClassNotFoundException) {
    null
  } catch (_: InvalidClassException) {
    null
  } catch (_: NullPointerException) {
    null
  }

  override fun scheduleNotification(request: NotificationRequest) {
    if (request.trigger == null) {
      NotificationsService.receive(context, Notification(request))
      return
    }

    if (request.trigger !is SchedulableNotificationTrigger) {
      if (request.trigger is ChannelAwareTrigger) {
        NotificationsService.receive(context, Notification(request))
        return
      }
      throw IllegalArgumentException(
        "Notification request \\"\${request.identifier}\\" does not have a schedulable trigger (it's \${request.trigger}). Refusing to schedule."
      )
    }

    val nextTriggerDate = (request.trigger as SchedulableNotificationTrigger).nextTriggerDate()
    if (nextTriggerDate == null) {
      Log.d(TAG, "Notification request \\"\${request.identifier}\\" will not trigger in the future, removing.")
      removeScheduledNotifications(listOf(request.identifier))
      return
    }

    store.saveNotificationRequest(request)
    setupAlarm(
      nextTriggerDate.time,
      NotificationsService.createNotificationTrigger(context, request.identifier)
    )
    enqueueBackupWork(request.identifier, nextTriggerDate.time)
  }

  override fun triggerNotification(identifier: String) {
    synchronized(triggerLock) {
      val request = try {
        store.getNotificationRequest(identifier)
      } catch (e: ClassNotFoundException) {
        Log.e(TAG, "Failed to deserialize notification $identifier, removing: \${e.message}", e)
        removeScheduledNotifications(listOf(identifier))
        return
      } catch (e: InvalidClassException) {
        Log.e(TAG, "Invalid class for notification $identifier, removing: \${e.message}", e)
        removeScheduledNotifications(listOf(identifier))
        return
      } catch (e: IOException) {
        Log.e(TAG, "IO error reading notification $identifier, removing: \${e.message}", e)
        removeScheduledNotifications(listOf(identifier))
        return
      } catch (e: NullPointerException) {
        Log.e(TAG, "Null error reading notification $identifier, removing: \${e.message}", e)
        removeScheduledNotifications(listOf(identifier))
        return
      }

      if (request == null) {
        return
      }

      val trigger = request.trigger
      if (trigger is DateTrigger) {
        val triggerTs = trigger.timestamp
        if (System.currentTimeMillis() + EARLY_TRIGGER_TOLERANCE_MS < triggerTs) {
          scheduleNotification(request)
          return
        }

        store.removeNotificationRequest(identifier)
        alarmManager.cancel(NotificationsService.createNotificationTrigger(context, identifier))
        runCatching {
          WorkManager.getInstance(context).cancelUniqueWork(workName(identifier))
        }.onFailure {
          Log.w(TAG, "Failed to cancel WorkManager task for $identifier: \${it.message}")
        }

        NotificationsService.receive(context, Notification(request))
      } else {
        NotificationsService.receive(context, Notification(request))
        scheduleNotification(request)
      }
    }
  }

  override fun removeScheduledNotifications(identifiers: Collection<String>) {
    identifiers.forEach { identifier ->
      alarmManager.cancel(NotificationsService.createNotificationTrigger(context, identifier))
      runCatching {
        WorkManager.getInstance(context).cancelUniqueWork(workName(identifier))
      }.onFailure {
        Log.w(TAG, "Failed to cancel WorkManager task for $identifier: \${it.message}")
      }
      store.removeNotificationRequest(identifier)
    }
  }

  override fun removeAllScheduledNotifications() {
    runCatching {
      WorkManager.getInstance(context).cancelAllWorkByTag(WORK_TAG)
    }.onFailure {
      Log.w(TAG, "Failed to cancel all WorkManager tasks: \${it.message}")
    }
    store.removeAllNotificationRequests().forEach { identifier ->
      alarmManager.cancel(NotificationsService.createNotificationTrigger(context, identifier))
    }
  }

  private fun setupAlarm(triggerAtMillis: Long, operation: PendingIntent) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()) {
      AlarmManagerCompat.setExactAndAllowWhileIdle(
        alarmManager,
        AlarmManager.RTC_WAKEUP,
        triggerAtMillis,
        operation
      )
    } else {
      AlarmManagerCompat.setAndAllowWhileIdle(
        alarmManager,
        AlarmManager.RTC_WAKEUP,
        triggerAtMillis,
        operation
      )
    }
  }

  private fun enqueueBackupWork(identifier: String, triggerAtMillis: Long) {
    runCatching {
      val delayMillis = (triggerAtMillis - System.currentTimeMillis()).coerceAtLeast(0L)
      val workRequest = OneTimeWorkRequestBuilder<ScheduledNotificationWorker>()
        .setInitialDelay(delayMillis, TimeUnit.MILLISECONDS)
        .setInputData(workDataOf(ScheduledNotificationWorker.KEY_IDENTIFIER to identifier))
        .addTag(WORK_TAG)
        .build()

      WorkManager.getInstance(context).enqueueUniqueWork(
        workName(identifier),
        ExistingWorkPolicy.REPLACE,
        workRequest
      )
    }.onFailure {
      Log.w(TAG, "Failed to enqueue WorkManager backup for $identifier: \${it.message}")
    }
  }
}
`;
}

function addWorkManagerDependency(gradleContents) {
	if (gradleContents.includes("androidx.work:work-runtime-ktx")) {
		return gradleContents;
	}

	const marker = "dependencies {";
	const index = gradleContents.indexOf(marker);
	if (index === -1) {
		throw new Error(
			"Could not find dependencies block in android/app/build.gradle",
		);
	}

	const insertPos = index + marker.length;
	return (
		gradleContents.slice(0, insertPos) +
		`\n    ${WORK_RUNTIME_DEPENDENCY}` +
		gradleContents.slice(insertPos)
	);
}

function withReliableLocalNotifications(config) {
	config = withAppBuildGradle(config, (modConfig) => {
		if (modConfig.modResults.language === "groovy") {
			modConfig.modResults.contents = addWorkManagerDependency(
				modConfig.modResults.contents,
			);
		} else {
			throw new Error(
				"Cannot modify build.gradle because it is not Groovy.",
			);
		}
		return modConfig;
	});

	config = withAndroidManifest(config, (modConfig) => {
		const manifest = modConfig.modResults.manifest;
		manifest.$ = manifest.$ || {};
		manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";

		if (Array.isArray(manifest["uses-permission"])) {
			manifest["uses-permission"] = manifest["uses-permission"].filter(
				(item) =>
					item?.$?.["android:name"] !== SCHEDULE_EXACT_ALARM_PERMISSION,
			);
		}

		const application = manifest.application?.[0];
		if (!application) {
			throw new Error("Could not find <application> in AndroidManifest.xml");
		}

		const packageName =
			modConfig.android?.package || "com.balance.tracking.app";
		const fqServiceName = `${packageName}${BALANCIO_NOTIFICATIONS_SERVICE_REL}`;
		const existingReceivers = Array.isArray(application.receiver)
			? application.receiver
			: [];

		const filteredReceivers = existingReceivers.filter((receiver) => {
			const name = receiver?.$?.["android:name"];
			return (
				name !== EXPO_NOTIFICATIONS_SERVICE &&
				name !== BALANCIO_NOTIFICATIONS_SERVICE_REL &&
				name !== fqServiceName
			);
		});

		filteredReceivers.push(
			{
				$: {
					"android:name": EXPO_NOTIFICATIONS_SERVICE,
					"android:enabled": "false",
					"tools:replace": "android:enabled",
				},
			},
			{
				$: {
					"android:name": BALANCIO_NOTIFICATIONS_SERVICE_REL,
					"android:enabled": "true",
					"android:exported": "false",
				},
				"intent-filter": [
					{
						$: { "android:priority": "10" },
						action: [
							{
								$: {
									"android:name":
										"expo.modules.notifications.NOTIFICATION_EVENT",
								},
							},
							{
								$: {
									"android:name":
										"android.intent.action.BOOT_COMPLETED",
								},
							},
							{
								$: {
									"android:name": "android.intent.action.REBOOT",
								},
							},
							{
								$: {
									"android:name":
										"android.intent.action.QUICKBOOT_POWERON",
								},
							},
							{
								$: {
									"android:name":
										"com.htc.intent.action.QUICKBOOT_POWERON",
								},
							},
							{
								$: {
									"android:name":
										"android.intent.action.MY_PACKAGE_REPLACED",
								},
							},
						],
					},
				],
			},
		);

		application.receiver = filteredReceivers;
		return modConfig;
	});

	config = withDangerousMod(config, [
		"android",
		async (modConfig) => {
			const packageName =
				modConfig.android?.package || "com.balance.tracking.app";
			const targetDir = path.join(
				modConfig.modRequest.platformProjectRoot,
				"app/src/main/java",
				...packageName.split("."),
				"notifications",
			);

			fs.mkdirSync(targetDir, { recursive: true });
			fs.writeFileSync(
				path.join(targetDir, "BalancioNotificationsService.kt"),
				buildBalancioNotificationsServiceKt(packageName),
				"utf8",
			);
			fs.writeFileSync(
				path.join(targetDir, "BalancioSchedulingDelegate.kt"),
				buildBalancioSchedulingDelegateKt(packageName),
				"utf8",
			);
			fs.writeFileSync(
				path.join(targetDir, "ScheduledNotificationWorker.kt"),
				buildScheduledNotificationWorkerKt(packageName),
				"utf8",
			);

			return modConfig;
		},
	]);

	return config;
}

module.exports = withReliableLocalNotifications;
