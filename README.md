# Balance Tracking Mobile

Projeto inicial independente para iOS e Android, criado com React Native,
TypeScript e Expo.

## Stack

- Expo 57
- React Native 0.86
- React 19
- TypeScript 6
- Shopify Restyle (`Box`, `theme.ts`)
- Reactotron (apenas em `__DEV__`)
- React Native Firebase 23.5
- React Native OneSignal 5.2

## UX base

- Cores: `src/config/env.config.ts` (`PRIMARY_COLOR`, `SECONDARY_COLOR`)
- Tema: `src/theme/theme.ts`
- Box: `src/components/Box`
- Fontes Montserrat: `src/assets/fonts`
- Reactotron: `src/config/reactotron.ts`

## Instalação

```bash
yarn
```

## Prebuild (projetos nativos)

Na primeira vez, ou depois de alterar plugins/`app.json`:

```bash
yarn prebuild:clean
```

Ou por plataforma:

```bash
yarn prebuild:ios
yarn prebuild:android
```

## Rodar nos simuladores

```bash
yarn ios
# ou
yarn android
```

`yarn ios` / `yarn android` já geram o nativo se necessário e abrem o simulador.

## Firebase

Arquivos na raiz:

- `GoogleService-Info.plist` (iOS)
- `google-services.json` (Android)

Bundle / package alinhados ao Firebase: `com.balance.tracking.app`

## OneSignal

Crie `.env.local` quando for usar push:

```dotenv
EXPO_PUBLIC_ONESIGNAL_APP_ID=seu-app-id
```

## API

`EnvConfig.BASE_URL` em `src/config/env.config.ts` (vazio por enquanto).

Conta: `src/services/user.service.ts` (`POST /auth/register`, `POST /auth/login`). Sem `device_id` no body.

## Release (Android APK)

O workflow `.github/workflows/android-apk.yml` é disparado automaticamente quando uma tag `v*` é enviada, gerando o APK e publicando uma GitHub Release com o arquivo `balancio-<tag>.apk`.

> **Pré-requisitos no GitHub:** configure em **Settings > Secrets and variables > Actions**:
> - `BASE_URL`: URL da API injetada em `src/config/env.config.ts` durante o build.
> - `RELEASE_TOKEN`: Personal Access Token (PAT) com permissão `Contents: Read and write` no repositório público `lorenzolpandolfo/balancio` para publicar a release mirror.

1. Atualize `expo.version` e `expo.android.versionCode` no `app.json` e envie para a `main`.
2. Crie e envie a tag:

```bash
git tag v1.1.2
git push origin v1.1.2
```

Também é possível gerar manualmente pelo GitHub em **Actions > Build Android APK > Run workflow**, marcando **Criar GitHub Release com o APK gerado** (o campo `release_tag` é opcional; se vazio, usa `v<expo.version>` do `app.json`).
