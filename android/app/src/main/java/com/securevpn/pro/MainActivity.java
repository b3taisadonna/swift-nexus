package com.securevpn.pro;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Must run before the WebView starts: it removes the old plain-text storage.
        WireGuardPlugin.purgePlainStorageIfNeeded(getApplicationContext());
        registerPlugin(WireGuardPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
