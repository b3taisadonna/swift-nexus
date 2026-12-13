package com.securevpn.pro;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.VpnService;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.wireguard.android.backend.BackendException;
import com.wireguard.android.backend.GoBackend;
import com.wireguard.android.backend.Statistics;
import com.wireguard.android.backend.Tunnel;
import com.wireguard.config.BadConfigException;
import com.wireguard.config.Config;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Real WireGuard tunnel control for the web UI.
 * Uses the official WireGuard Android library (com.wireguard.android:tunnel)
 * and its GoBackend, which implements android.net.VpnService.
 */
@CapacitorPlugin(name = "WireGuard")
public class WireGuardPlugin extends Plugin {

    private static final String DEFAULT_TUNNEL_NAME = "securevpn";
    private static final String PREFS_NAME = "securevpn_store";
    private static final String PREF_TUNNELS = "tunnels";
    private static final String KEY_ALIAS = "securevpn_store_key";
    private static final String PREF_PURGE_DONE = "plain_storage_purged";
    private static final int GCM_IV_BYTES = 12;
    private static final int GCM_TAG_BITS = 128;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private GoBackend backend;
    private Tunnel tunnel;
    private String tunnelName = DEFAULT_TUNNEL_NAME;

    @Override
    public void load() {
        backend = new GoBackend(getContext());
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private final class AppTunnel implements Tunnel {
        private final String name;

        AppTunnel(final String name) {
            this.name = name;
        }

        @Override
        public String getName() {
            return name;
        }

        @Override
        public void onStateChange(final Tunnel.State newState) {
            JSObject ret = new JSObject();
            ret.put("state", newState.name());
            notifyListeners("stateChange", ret);
        }
    }

    /** Ask Android for the VPN consent dialog. */
    @PluginMethod
    public void prepare(PluginCall call) {
        Intent intent = VpnService.prepare(getContext());
        if (intent == null) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        startActivityForResult(call, intent, "vpnPermissionResult");
    }

    @ActivityCallback
    private void vpnPermissionResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        JSObject ret = new JSObject();
        ret.put("granted", result.getResultCode() == Activity.RESULT_OK);
        call.resolve(ret);
    }

    /** Start the tunnel with a wg-quick config text. */
    @PluginMethod
    public void connect(final PluginCall call) {
        final String configText = call.getString("config");
        if (configText == null || configText.trim().isEmpty()) {
            call.reject("WireGuard config is empty.");
            return;
        }

        final Config config;
        try {
            config = Config.parse(new ByteArrayInputStream(configText.getBytes(StandardCharsets.UTF_8)));
        } catch (IOException | BadConfigException e) {
            call.reject("Invalid WireGuard config: " + e.getMessage());
            return;
        }

        final String name = sanitizeName(call.getString("name", DEFAULT_TUNNEL_NAME));

        executor.execute(() -> {
            try {
                if (tunnel == null || !name.equals(tunnel.getName())) {
                    tunnel = new AppTunnel(name);
                }
                tunnelName = name;
                Tunnel.State state = backend.setState(tunnel, Tunnel.State.UP, config);
                JSObject ret = new JSObject();
                ret.put("state", state.name());
                ret.put("name", name);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject(describe(e), e);
            }
        });
    }

    /** Stop the tunnel. */
    @PluginMethod
    public void disconnect(final PluginCall call) {
        final Tunnel current = tunnel;
        if (current == null) {
            JSObject ret = new JSObject();
            ret.put("state", Tunnel.State.DOWN.name());
            call.resolve(ret);
            return;
        }
        executor.execute(() -> {
            try {
                Tunnel.State state = backend.setState(current, Tunnel.State.DOWN, null);
                JSObject ret = new JSObject();
                ret.put("state", state.name());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject(describe(e), e);
            }
        });
    }

    /** Real tunnel state and traffic counters. */
    @PluginMethod
    public void getStatus(final PluginCall call) {
        final Tunnel current = tunnel;
        executor.execute(() -> {
            String state = Tunnel.State.DOWN.name();
            long rx = 0;
            long tx = 0;
            if (current != null) {
                try {
                    Tunnel.State backendState = backend.getState(current);
                    if (backendState != null) {
                        state = backendState.name();
                    }
                    if (Tunnel.State.UP.name().equals(state)) {
                        Statistics statistics = backend.getStatistics(current);
                        if (statistics != null) {
                            rx = statistics.totalRx();
                            tx = statistics.totalTx();
                        }
                    }
                } catch (Exception ignored) {
                    // Backend is not ready yet; report DOWN.
                }
            }
            JSObject ret = new JSObject();
            ret.put("state", state);
            ret.put("rx", rx);
            ret.put("tx", tx);
            ret.put("name", tunnelName);
            call.resolve(ret);
        });
    }

    /** WireGuard library version, e.g. "1.0.20230706". */
    @PluginMethod
    public void getVersion(final PluginCall call) {
        executor.execute(() -> {
            String version = "";
            try {
                version = backend.getVersion();
            } catch (Exception ignored) {
            }
            JSObject ret = new JSObject();
            ret.put("version", version == null ? "" : version);
            call.resolve(ret);
        });
    }

    /**
     * Store the config list encrypted with an AES key from the Android Keystore.
     * The key never leaves the keystore, so the private key is not readable as plain text.
     */
    @PluginMethod
    public void saveTunnels(final PluginCall call) {
        final String data = call.getString("data", "[]");
        executor.execute(() -> {
            try {
                storeEncrypted(data == null ? "[]" : data);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Could not save the configs: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void loadTunnels(final PluginCall call) {
        executor.execute(() -> {
            String data = "[]";
            try {
                String stored = prefs().getString(PREF_TUNNELS, null);
                if (stored != null && !stored.isEmpty()) {
                    try {
                        data = decrypt(stored);
                    } catch (Exception broken) {
                        // Key is gone (for example after a restore). Drop the unreadable data.
                        prefs().edit().remove(PREF_TUNNELS).apply();
                        data = "[]";
                    }
                }
            } catch (Exception ignored) {
                data = "[]";
            }
            JSObject ret = new JSObject();
            ret.put("data", data);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void clearTunnels(final PluginCall call) {
        executor.execute(() -> {
            prefs().edit().remove(PREF_TUNNELS).apply();
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        });
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    /**
     * Delete the old plain-text WebView storage once the encrypted store holds configs.
     * Old versions kept the private key in localStorage. LevelDB keeps deleted entries
     * until it rewrites its files, so the folder goes away as a whole.
     * Call this before the WebView starts.
     */
    static void purgePlainStorageIfNeeded(final Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (prefs.getBoolean(PREF_PURGE_DONE, false)) {
            return;
        }
        String encrypted = prefs.getString(PREF_TUNNELS, null);
        if (encrypted == null || encrypted.isEmpty()) {
            // Nothing migrated yet. Keep the old data so the app can move it.
            return;
        }
        java.io.File levelDb = new java.io.File(
                context.getFilesDir().getParentFile(),
                "app_webview/Default/Local Storage/leveldb");
        deleteRecursive(levelDb);
        prefs.edit().putBoolean(PREF_PURGE_DONE, true).apply();
    }

    private static void deleteRecursive(final java.io.File file) {
        if (file == null || !file.exists()) {
            return;
        }
        java.io.File[] children = file.listFiles();
        if (children != null) {
            for (java.io.File child : children) {
                deleteRecursive(child);
            }
        }
        //noinspection ResultOfMethodCallIgnored
        file.delete();
    }

    private void storeEncrypted(final String plain) throws Exception {
        prefs().edit().putString(PREF_TUNNELS, encrypt(plain)).apply();
    }

    private SecretKey encryptionKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance("AndroidKeyStore");
        keyStore.load(null);
        if (keyStore.containsAlias(KEY_ALIAS)) {
            return ((KeyStore.SecretKeyEntry) keyStore.getEntry(KEY_ALIAS, null)).getSecretKey();
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return generator.generateKey();
    }

    private String encrypt(final String plain) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, encryptionKey());
        byte[] iv = cipher.getIV();
        byte[] payload = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
        byte[] combined = new byte[iv.length + payload.length];
        System.arraycopy(iv, 0, combined, 0, iv.length);
        System.arraycopy(payload, 0, combined, iv.length, payload.length);
        return Base64.encodeToString(combined, Base64.NO_WRAP);
    }

    private String decrypt(final String encoded) throws Exception {
        byte[] combined = Base64.decode(encoded, Base64.NO_WRAP);
        if (combined.length <= GCM_IV_BYTES) {
            throw new IllegalArgumentException("Stored data is too short");
        }
        byte[] iv = Arrays.copyOfRange(combined, 0, GCM_IV_BYTES);
        byte[] payload = Arrays.copyOfRange(combined, GCM_IV_BYTES, combined.length);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, encryptionKey(), new GCMParameterSpec(GCM_TAG_BITS, iv));
        return new String(cipher.doFinal(payload), StandardCharsets.UTF_8);
    }

    private static String sanitizeName(final String raw) {
        if (raw == null) {
            return DEFAULT_TUNNEL_NAME;
        }
        String cleaned = raw.replaceAll("[^a-zA-Z0-9_=+.-]", "").trim();
        if (cleaned.isEmpty()) {
            return DEFAULT_TUNNEL_NAME;
        }
        return cleaned.length() > 15 ? cleaned.substring(0, 15) : cleaned;
    }

    private static String describe(final Exception e) {
        if (e instanceof BackendException) {
            BackendException.Reason reason = ((BackendException) e).getReason();
            switch (reason) {
                case VPN_NOT_AUTHORIZED:
                    return "Android did not allow the VPN. Open the app and allow the VPN request.";
                case DNS_RESOLUTION_FAILURE:
                    return "The VPN server name could not be resolved. Check the Endpoint in your config.";
                case TUN_CREATION_ERROR:
                case UNABLE_TO_START_VPN:
                    return "Android could not start the VPN. Another VPN app may be active.";
                case TUNNEL_MISSING_CONFIG:
                    return "The config is missing. Import the WireGuard config again.";
                default:
                    return e.getMessage() != null ? e.getMessage() : "The tunnel failed with " + reason.name();
            }
        }
        return e.getMessage() != null ? e.getMessage() : e.toString();
    }
}
