# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/0baddf63-fb4d-4daf-a163-75917a5da06a

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/0baddf63-fb4d-4daf-a163-75917a5da06a) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/0baddf63-fb4d-4daf-a163-75917a5da06a) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/tips-tricks/custom-domain#step-by-step-guide)

## Android APK (test build)

The app is wrapped with Capacitor. The web files are packed into the APK, so the app runs without a server.

### How the VPN works

The app is a real WireGuard client. It uses the official WireGuard library
(`com.wireguard.android:tunnel`) and the Android `VpnService` API. The native bridge is
`android/app/src/main/java/com/securevpn/pro/WireGuardPlugin.java`, the web side is `src/lib/wireguard.ts`.

The app needs a WireGuard config from a VPN provider or from your own server. Open **Add WireGuard config**
and paste the text of the `.conf` file (`[Interface]` with `PrivateKey`, `[Peer]` with `PublicKey` and `Endpoint`).
The app does not ship a server, keys or accounts.

### Get a config from Proton VPN

A Proton VPN account also works, including the free plan. The free plan allows WireGuard config
files with the option **VPN Accelerator**. You get three countries and one device.

1. Sign in at `account.protonvpn.com`.
2. Open **Downloads** -> **WireGuard configuration**.
3. Enter a name, select the platform **Android**, and select a server.
4. Click **Create**, then **Download**. You get a `.conf` file.
5. Open the file with a text editor, copy all lines and paste them into **Add WireGuard config**.

The app reads the Proton format (comment lines, `DNS`, `AllowedIPs = 0.0.0.0/0, ::/0`).
The `.conf` file holds the private key. Keep it private.

### Get a config from your own server

You do not need a `.conf` file. `scripts/wg-server-setup.sh` sets up WireGuard on a fresh
Debian or Ubuntu server and prints the text for **Add WireGuard config**.

1. Rent a small server (VPS) with Debian 12 or Ubuntu 22.04/24.04, for example at Hetzner or Netcup.
2. Copy the script to the server:

   ```sh
   scp scripts/wg-server-setup.sh root@SERVER-IP:/root/
   ```

3. Run it on the server:

   ```sh
   ssh root@SERVER-IP 'bash /root/wg-server-setup.sh phone'
   ```

4. Copy the block between `----------- cut here -----------` and `------------ end --------------`.
   Paste it into the app under **Add WireGuard config** and save.

More devices: run the script again with another name, for example
`sudo bash wg-server-setup.sh laptop`. Every name gets its own keys and address.

The script needs port `51820/udp` open. It opens the port itself when `ufw` is active.
Check the firewall of your hoster as well.

### Where the configs are stored

On Android the configs do not live in the web storage. The native plugin saves the whole list
encrypted with an AES-256 key from the Android Keystore (`shared_prefs/securevpn_store.xml`).
The key stays in the keystore, so the private key is never written as plain text.
The web side is `src/lib/tunnelStore.ts`. In a browser the list falls back to `localStorage` for previews.
Old versions kept the list in `localStorage`. The app moves those configs into the encrypted store
on first start and then deletes the old plain-text WebView storage.

```sh
# Build the debug APK and copy it to the project root
bash scripts/build-apk.sh
```

Result: `SecureVPN-Pro-debug.apk` (also `android/app/build/outputs/apk/debug/app-debug.apk`).

```sh
# Install on a connected phone or running emulator
adb install -r SecureVPN-Pro-debug.apk
```

After a code change, run `bash scripts/build-apk.sh` again.

