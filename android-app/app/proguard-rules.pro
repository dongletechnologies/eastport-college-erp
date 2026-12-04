# Keep Eastport JavaScript Bridge intact
-keepclassmembers class ke.ac.eastportinternationalcollege.erp.MainActivity$EastportAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
