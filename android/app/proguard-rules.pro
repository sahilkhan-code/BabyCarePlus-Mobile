# Add project specific ProGuard rules here.

# ─── React Native core ────────────────────────────────────────────────────────
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# ─── React Native Encrypted Storage ──────────────────────────────────────────
-keep class com.emeraldsanto.encryptedstorage.** { *; }

# ─── Firebase ─────────────────────────────────────────────────────────────────
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.firebase.**
-dontwarn com.google.android.gms.**

# ─── Crashlytics ──────────────────────────────────────────────────────────────
-keepattributes SourceFile,LineNumberTable
-keep public class * extends java.lang.Exception
-keep class com.crashlytics.** { *; }
-dontwarn com.crashlytics.**

# ─── OkHttp / Networking ─────────────────────────────────────────────────────
-dontwarn okhttp3.**
-dontwarn okio.**
-keepnames class okhttp3.internal.publicsuffix.PublicSuffixDatabase

# ─── Keep JS bridge annotations ───────────────────────────────────────────────
-keepclassmembers class * {
  @com.facebook.react.bridge.ReactMethod *;
}

# ─── Google Sign-In ────────────────────────────────────────────────────────────
-keep class com.google.android.gms.auth.** { *; }
-keep class com.google.android.gms.auth.api.signin.** { *; }
-keep class com.google.android.gms.common.api.** { *; }
-keep class com.google.android.gms.tasks.** { *; }
-keep class * implements com.google.android.gms.common.api.Result { *; }
-keep class * implements com.google.android.gms.common.internal.safeparcel.SafeParcelable { *; }
-dontwarn com.google.android.gms.auth.**

# ─── @react-native-google-signin ───────────────────────────────────────────────
-keep class com.reactnativegooglesignin.** { *; }
-keepclassmembers class com.reactnativegooglesignin.** { *; }

# ─── Kotlin ───────────────────────────────────────────────────────────────────
-keep class kotlin.** { *; }
-keep class kotlin.Metadata { *; }
-dontwarn kotlin.**
