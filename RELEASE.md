# Android release configuration

Keep private staging builds in a separate directory using build-staging.ps1. That script substitutes the staging origin, Firebase client, package name, invite and debug signing. Never distribute the staging APK or copy its generated source into Mobile.

For production, leave PRODUCTION_ORIGIN in src/utils/constants.js empty until the production API is approved. Then set it to the HTTPS origin without a path or trailing slash. The development endpoint is selected only in debug mode.

Use a Play-authorized upload key stored outside the checkout. Do not reuse the previously tracked JKS. Check the Play signing and upload certificates before changing any existing app identity. Supply Gradle properties through a private user configuration or CI secrets. For environment variables use these names.

- ORG_GRADLE_PROJECT_MYAPP_UPLOAD_STORE_FILE (absolute path)
- ORG_GRADLE_PROJECT_MYAPP_UPLOAD_STORE_PASSWORD
- ORG_GRADLE_PROJECT_MYAPP_UPLOAD_KEY_ALIAS
- ORG_GRADLE_PROJECT_MYAPP_UPLOAD_KEY_PASSWORD

From android, run gradlew.bat :app:verifyProduction before :app:bundleRelease. The pre-release build includes the guard. It rejects missing configuration, common development or staging origins, keys inside the checkout and the default debug alias. A passing configuration check cannot establish ownership of an endpoint or key.

Verify the exact AAB's package, version, signing certificate, Firebase project, OAuth client and API host before an approved Play internal upload. Reject any bundle containing a development tunnel, staging invite or staging endpoint. Record its SHA-256 and the matching backend revision. Never commit an upload key, passwords or generated staging configuration.
