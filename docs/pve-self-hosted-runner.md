# PVE self-hosted runner for the manual Kubuntu build

This repository's **Manual Kubuntu 24.04 Build** workflow defaults to a
repository-level GitHub Actions self-hosted runner with these labels:

```yaml
runs-on: [self-hosted, Linux, X64, marktext-builder]
```

A GitHub-hosted `ubuntu-24.04` runner can be selected manually if the PVE
runner is offline. Both choices retain manual triggering, validation, and
publishing to GitHub Releases instead of Actions artifacts.

## Requirements

- Ubuntu **24.04 amd64** VM or CT running on the home PVE server, with outbound
  HTTPS access to GitHub and enough free disk space for Electron builds.
- A non-root service account (the examples below use `runner`) with
  **passwordless `sudo`** for unattended apt/dpkg commands, plus `curl`, `tar`,
  and `git`. Verify with `sudo -n true` as the runner user.
- A recent GitHub Actions runner supporting Node.js 24 based actions.
- Do not install a second runner into the existing runner's directory.
  A repository-level runner registered to `tachiyomiJ2K` does **not**
  automatically receive jobs from `marktext`. Use a separate runner
  installation and systemd service for this repository.
- Prefer a dedicated VM/CT because the build job installs build dependencies
  and its generated Debian package on the runner during validation.
  If sharing the Android runner's VM/CT, ensure the packages and workloads
  will not interfere.

## Register this repository's runner

1. Open <https://github.com/pulipulichen/marktext/settings/actions/runners/new>,
   select **Linux / x64**, and follow its runner-download and SHA-256
   verification commands. Registration tokens are short-lived: generate a fresh
   one when ready to configure.
2. In the intended VM/CT, create a **separate** runner directory as the `runner`
   user:

   ```bash
   sudo install -d -o runner -g runner /opt/actions-runner/repos/marktext
   sudo -iu runner
   cd /opt/actions-runner/repos/marktext
   # Run the GitHub-provided download, checksum verification, and extract commands here.
   ```

3. Register with the custom `marktext-builder` label (do not paste the token
   into a public log or commit it to the repository):

   ```bash
   read -rsp 'MarkText registration token: ' RUNNER_TOKEN; echo
   ./config.sh \
     --url https://github.com/pulipulichen/marktext \
     --token "$RUNNER_TOKEN" \
     --name puli-home-marktext \
     --labels marktext-builder \
     --work _work \
     --unattended
   unset RUNNER_TOKEN
   exit
   ```

4. Install and start the runner as a service on that VM/CT:

   ```bash
   cd /opt/actions-runner/repos/marktext
   sudo ./svc.sh install runner
   sudo ./svc.sh start
   sudo ./svc.sh status
   ```

5. Verify it appears as **Online / Idle** under
   <https://github.com/pulipulichen/marktext/settings/actions/runners> and has
   labels `self-hosted`, `Linux`, `X64`, and `marktext-builder`.

## Build and verify

1. Visit <https://github.com/pulipulichen/marktext/actions/workflows/build-kubuntu.yml>.
2. Choose **Run workflow**, select the `develop` branch and `build_ref`.
3. Leave `runner = pve` to build on your home PVE runner, or select
   `github-hosted` to use GitHub's `ubuntu-24.04` machine.
4. Verify the job starts on the expected runner, finishes its installation and
   clipboard checks, and produces a prerelease with `.deb`, `.AppImage`
   (when generated), and `SHA256SUMS.txt` under
   <https://github.com/pulipulichen/marktext/releases>.

## Troubleshooting

- **Queued / Waiting for a runner:** Check service status, repository runner
  registration, and all four labels. A runner registered only to
  `tachiyomiJ2K` will not match this repository.
- **Runner offline:** Confirm the service is running and outbound HTTPS access
  to GitHub works.
- **Missing `gh`:** The workflow installs GitHub CLI with apt before publishing
  the Release.
- **Unsupported distribution:** The workflow builds and validates an Ubuntu
  24.04 amd64 installation. Use an Ubuntu 24.04 host for dependable results.
- **Unsafe/untrusted builds:** Only run the manual build for trusted refs.
  Avoid moving pull-request jobs from untrusted forks onto this private-host
  runner.
