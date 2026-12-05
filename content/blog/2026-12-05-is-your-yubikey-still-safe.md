---
slug: is-your-yubikey-still-safe
title: "Is Your YubiKey Still Safe? Steelmanning the NSA Panic"
date: '2026-12-05T08:00:00Z'
draft: true
description: "Your YubiKey is still one of the best defenses against phishing you can buy. It also relies on cryptography that is suddenly under a lot of scrutiny. I built the strongest case that YubiKeys are in trouble, tried to break it, and ended up with an audit list."
tags:
- security
- cryptography
- yubikey
- post-quantum
---

Your YubiKey is still one of the best defenses against credential phishing you can buy. It also relies on cryptography that is suddenly under a lot of scrutiny. Both of these things are true at the same time, and that's what makes this week's news so awkward.

## What happened this week

On December 2, the NSA urged operators of National Security Systems to speed up the move to post-quantum cryptography. The advisory, [Immediate Actions to Push Toward Post-Quantum](https://www.aha.org/system/files/media/file/2026/12/national-security-agency-cybersecurity-advisory-immediate-actions-to-push-toward-post-quantum-december-2026.pdf) (PP-26-4956), came after [AI labs privately disclosed discoveries](https://www.securitymagazine.com/articles/102759-nsa-urges-immediate-transition-to-post-quantum-cryptography) affecting cryptography in use today. Note that the trigger wasn't a breakthrough in quantum computing.

The same day, the NSA, CISA and the White House cyber office put out a [joint statement](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf) saying the advances don't constitute an immediate, widespread threat.

Nobody has publicly said what broke. So everyone is reading tea leaves. One of the more careful readings comes from Filippo Valsorda, who maintains Go's cryptographic libraries. His conclusion is that 256-bit elliptic curves are [likely broken or substantially weaker than previously believed](https://words.filippo.io/nsa-advisory/). If he's right, P-256 and the Curve25519 family (including Ed25519) are among the algorithms worth reassessing.

Why does this matter for your YubiKey? Every YubiKey 5 supports P-256, and it's widely used for FIDO authentication. Newer firmware also supports Ed25519. What the other applications on the device use depends on how they were provisioned.

So I did what I'd want a vendor to do. I built the strongest case I could that YubiKeys are in trouble. Then I tried to break it.

## The steelman: your YubiKey is in trouble

Here's the alarmist case at its strongest. I've tried to keep the evidence separate from the inference.

**1. The advisory points at your curves by omission.** The inventory step singles out EdDSA and ECDH/ECDSA curves other than P-384 and P-521, alongside a few other algorithm families. RSA isn't among those examples. The advisory recommends RSA-3072 or P-384 as the baseline for roots when updating infrastructure, with a footnote acknowledging that RSA-2048 may be needed for legacy support. There's no comparable exception for P-256. See pages 1 and 2 of the [original advisory](https://www.aha.org/system/files/media/file/2026/12/national-security-agency-cybersecurity-advisory-immediate-actions-to-push-toward-post-quantum-december-2026.pdf).

**2. The browser vendors are acting like it's real.** [Chrome intends to stop trusting P-256 CA keys](https://blog.google/security/keeping-https-connections-safe-in-chrome/) on March 15, 2027. That applies to root and intermediate CA keys, not P-256 across the board, although Google also recommends moving server keys off the curve. [Mozilla's cryptographers](https://blog.mozilla.org/en/mozilla/post-quantum-transition/) say they haven't been told what the discovery is, but understand that there has been a substantial classical cryptanalytic advance. They describe a possible "immediate but narrow threat" to high-value targets. Browser vendors don't set migration deadlines like this lightly.

**3. The attack appears to be classical.** That's Mozilla's understanding, not a published result. One [outside analysis](https://deadneurons.substack.com/p/interpreting-the-nsa-advisory) speculates that a new algorithm could beat Pollard's rho and cut the work against 256-bit curves from roughly 2^128 to somewhere between 2^64 and 2^85 operations. Those numbers are speculation, not measurements. Even 2^64 elliptic-curve operations is an enormous computation. Whether an attack like this is practical depends on the type of operation, memory, parallelism, and whether precomputation can be reused across targets. None of that is public.

**4. You can't patch an existing YubiKey.** Yubico's [firmware manual](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-firmware-overview.html) confirms the firmware can't be updated after programming. We saw what that means in 2024, when an [Infineon side-channel vulnerability](https://www.yubico.com/support/security-advisories/ysa-2024-03/) meant replacing affected devices to get a hardware-level fix. The same goes for adding new algorithms to an existing YubiKey 5. Yubico's next-generation PQC key uses a new secure element, so if you want native PQC, you'll need a new device.

**5. The common algorithm is the weak spot, and you rarely get to pick.** According to [Yubico's technical manual](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html), FIDO2 on the YubiKey 5 supports P-256 across the series, Ed25519 from firmware 5.2 and P-384 from 5.6. But the relying party offers the algorithms it accepts, and the client and authenticator negotiate from there. As a user, you generally can't force a website to create a P-384 passkey. Hardware support is only one part of the equation.

**6. Public keys are more exposed than you might think.** SSH and OpenPGP public keys are often published on purpose. WebAuthn credential public keys are stored by relying parties and may also end up in backups or logs. With ECDSA, you can recover candidate public keys from a signature and its message ([SEC 1, section 4.1.6](https://www.secg.org/sec1-v2.pdf)). And if X25519 itself is weakened enough, recorded TLS sessions that relied only on X25519 key agreement could become decryptable later. A properly implemented hybrid ML-KEM key exchange is meant to address that confidentiality risk. In other words, passkey registration and login traffic could become relevant even without a breach of the relying party's database.

**7. Attestation is classical too.** Existing YubiKey attestation relies on classical cryptography. If the attestation signing keys or their trust chains become forgeable, software could pose as an approved hardware authenticator during registration. That would weaken enterprise policies that rely on attestation to enforce hardware-only enrollment. It wouldn't automatically compromise every existing credential. Yubico's [next-generation beta](https://www.yubico.com/pqc-beta-program/) includes an updated attestation design that's meant to evolve with the emerging FIDO standards.

Put it all together: the curves are suspect, existing devices can't change, the ecosystem limits your choice of algorithm, and the replacement hardware is in beta. That's a serious argument, and I don't think it should be dismissed.

## Where the steelman breaks

The alarmist case is strong on circumstantial evidence. It's a lot weaker on what we actually know about the attack and what it means in practice.

**Nothing is published, and the continuity reading is credible.** The advisory doesn't explicitly name P-256. The NSA's guidance for National Security Systems already moved toward stronger classical algorithms back in 2015. The new inventory list is also broader than a warning about 256-bit curves. It includes all of EdDSA, even though Ed448 exists, and exempts P-521 from one inventory example even though P-521 isn't in the advisory's CNSA 1.0 appendix. [The alternative reading](https://postquantum.com/security-pqc/nsa-post-quantum-advisory/) is that this is simply an accelerated version of an existing migration plan. That doesn't explain away the browser vendors' response, but it's a good reason not to read the inventory list as a disclosure of what's broken.

**A YubiKey login is a signature, not an encrypted secret.** A captured WebAuthn assertion can't just be replayed against a fresh challenge. And unlike an encrypted archive, an old login doesn't contain a secret that needs to stay confidential for decades. However, if the signature algorithm becomes practically breakable, a captured public key (including one recovered from an ECDSA assertion) could enable impersonation down the line. Migrating means enrolling a credential that uses an unaffected algorithm and then explicitly removing trust in the old one. Re-enrolling on the same suspect curve doesn't fix anything.

**The public key matters, but it isn't a security boundary.** WebAuthn doesn't usually publish credential public keys the way SSH and OpenPGP often do. TLS protects the traffic in transit, and most relying parties don't publish their credential databases. That narrows some attack paths, but it's no guarantee of secrecy. We also can't assume the undisclosed attack needs an expensive computation per key. A reusable precomputation or a multi-target attack would change the economics considerably.

**"Narrow" is carrying a lot of weight.** Mozilla's assessment is about well-resourced state actors and high-value targets. If that's you, start assessing your exposure now. For most people, credential phishing, session theft and account recovery abuse are still the more immediate risks. FIDO2 gives you excellent phishing resistance, but it can't generally stop someone from stealing an already authenticated session or bypassing it through a weak recovery process. Giving up hardware-backed FIDO today would mean throwing away a proven defense because of a risk nobody has quantified.

**The hardware isn't known to be broken.** Breaking a public-key algorithm is not the same thing as extracting a private key from a secure element. The hardware still enforces PIN and touch policies and still stops ordinary key export. But if an attacker can derive an equivalent private key mathematically, those physical protections won't stop forgery. Symmetric functions like OTP and HMAC have no known direct exposure to the suspected elliptic-curve weakness.

So the steelman survives, but in a much narrower form. Rather than "YubiKeys are broken," it boils down to this: **long-lived credentials that depend on suspect 256-bit curves deserve a fresh risk assessment, especially where the public keys are easy to get hold of or the consequences of compromise are severe.**

## The audit, function by function

A YubiKey is really several products in one shell, and they don't share a risk profile. The table below describes what happens if the suspected weakness turns out to be practical. It's not a list of demonstrated YubiKey vulnerabilities.

| Function                                               | Suspect algorithms                      | Exposure and impact                                                     | Interim mitigation                                     |
| ------------------------------------------------------ | --------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------ |
| OpenPGP encryption subkey                              | X25519, P-256 ECDH                      | Public keys often published; historical and future ciphertext at risk   | P-384 or RSA-4096; plan PQC encryption                 |
| PIV key management (9d and retired slots)              | P-256, X25519 where supported           | Certificate public keys; encrypted data or wrapped keys at risk         | P-384 or RSA-3072/4096 on firmware 5.7+                |
| OpenPGP and PIV signing                                | Ed25519, P-256                          | Public verification keys; forged releases, documents or commits         | P-384 or RSA-4096; update verifier trust               |
| PIV authentication (9a, 9e) and OpenPGP authentication | P-256, Ed25519 where supported          | Certificates or public authentication keys; identity impersonation      | P-384 or compatible RSA keys                           |
| SSH with FIDO keys                                     | ed25519-sk, ecdsa-sk (P-256)            | Public keys often distributed widely; unauthorized access               | Hybrid ML-DSA where supported, or PIV-backed P-384/RSA |
| FIDO2 passkeys and U2F                                 | P-256, Ed25519 (FIDO2 where supported)  | Relying-party records and potentially captured assertions; forged login | Retain phishing-resistant MFA; prepare migration       |
| FIDO, PIV and OpenPGP attestation                      | Depends on signing keys and trust chain | Forged hardware provenance                                              | Vendor and verifier mitigation                         |
| Yubico OTP, OATH-TOTP/HOTP, HMAC                       | Symmetric primitives                    | No known direct impact from suspected ECC weakness                      | Keep                                                   |

Algorithm support comes from Yubico's manuals for [FIDO](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html), [PIV](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-piv.html) and [OpenPGP](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-openpgp.html). OpenPGP ECC support starts with firmware 5.2.3. PIV supports RSA-3072 and RSA-4096 from firmware 5.7.

A few things didn't fit in the table.

**Encryption has a harvest-now problem.** Moving to P-384 or RSA-4096 may reduce your exposure to the suspected classical attack, but neither is post-quantum. Long-lived confidential data ultimately needs a proper PQC or hybrid encryption scheme. Re-encrypting protects the copies you still control. It can't protect ciphertext someone else has already captured. Keep the old decryption keys somewhere safe until your historical data and backups have been migrated or have aged out of retention.

**Signing keys have a backdating problem.** If your release key becomes forgeable, an attacker can sign a malicious artifact and claim it's old. Independently trusted timestamps and transparency logs can help prove that a signature or artifact existed before a compromise, provided those systems and their own trust anchors are still secure. A bare signature on a tarball can't. Rotating a release key also isn't enough if verifiers still accept the old one. I'd argue firmware signing and Secure Boot trust anchors deserve even higher priority than personal encryption keys, given their blast radius and how hard they are to replace.

**SSH is the awkward one.** [OpenSSH 10.6](https://www.openssh.org/releasenotes.html) supports hybrid ML-DSA/Ed25519 authentication with `ssh-mldsa44-ed25519`. The FIDO-backed SSH key types are still just `ed25519-sk` and `ecdsa-sk`. A P-384 or RSA key in a YubiKey PIV slot, used through compatible PKCS#11 middleware, is an interim hardware-backed alternative. Generate it on the device, set sensible PIN and touch policies, and test both client and server before you retire the old credential. Keep in mind that PIV and FIDO don't offer identical security properties. Also, SSH key exchange and authentication are two separate things. Your session may already be using hybrid post-quantum key exchange while still authenticating with classical keys.

**Your firmware decides your options.** Below 5.7, there's no RSA-3072 or RSA-4096 in PIV. Below 5.6, there's no P-384 in FIDO2. And no existing YubiKey 5 can be updated to add ML-DSA. On top of that, just because the device supports an algorithm doesn't mean the application using it does.

## What to do now

Don't pull your YubiKeys. Don't go back to TOTP just because of the advisory. Instead, work through the list below, prioritizing by exposure, blast radius, data lifetime and how hard things are to replace.

1. **Inventory.** Find your 256-bit curve keys, both on the device and off it. Include the algorithms used by the protocols, certificates and trust chains around them.
2. **Prioritize long-lived encryption and critical trust anchors.** For exposed OpenPGP encryption and PIV key management keys, consider P-384 or RSA-4096 as a stopgap, and plan a real PQC migration. Re-encrypt data you control where it makes sense. Treat firmware and release signing roots as high priority when a lot depends on them downstream.
3. **Rotate exposed signing keys.** Update the systems that verify signatures, not just the ones that produce them. Preserve independent evidence of historical signatures where you need it.
4. **Review production SSH.** Move high-value access off suspect curves where there's a compatible alternative. Prefer hybrid ML-DSA authentication where it's supported, or PIV-backed P-384/RSA if you need hardware isolation. Test the new access before revoking the old keys. And deal with key exchange separately.
5. **Keep your passkeys.** Keep two hardware keys enrolled where you can. Plan to enroll unaffected credentials once your providers and hardware support them, and explicitly revoke the old ones once you've migrated. High-risk organizations should look at additional independent authentication controls in the meantime.
6. **Think twice about large hardware orders.** Yubico's [post-quantum key has been in public beta since November 3](https://www.yubico.com/pqc-beta-program/), and it isn't meant for production use. Hold off on discretionary fleet purchases if you can, but don't delay rolling out phishing-resistant MFA where you need it today. Ask your vendors about migration timelines and replacement options.
7. **If you run a login system,** test ML-DSA support across your relying party, browsers, clients and authenticators. Prefer it in your WebAuthn algorithm parameters where you can actually verify it, with ES256 as a compatibility fallback where appropriate. Validate the negotiated algorithm, and plan for larger public keys and signatures. Track which credentials use which algorithm so you can retire the fallback later.

## Start with Seth Larson's one-liners, then go further

For step 1, Seth Larson's [How to find and upgrade SSH and PGP keys using P-256, ED25519, and Curve25519](https://sethmlarson.dev/how-to-find-and-upgrade-256-bit-curve-keys), published December 4, is a great starting point. His two commands find suspect SSH keys loaded into your agent and OpenPGP keys in your local keyring, while filtering out hybrid post-quantum keys.

His fallback advice is sensible too: hybrid ML-DSA for SSH where supported, P-384 otherwise, or RSA-4096 as a stopgap. He suggests a migration window of roughly three months rather than treating this as a drop-everything event. I think that's a reasonable planning horizon for a lot of ordinary setups, but it's not a universal safety deadline.

It's a starting point for a laptop, though, not a complete YubiKey audit:

- **Hardware keys need special treatment.** You can't switch OpenSSH's FIDO-backed key types to P-384 by changing the key size. A YubiKey-backed P-384 SSH credential needs a different interface, such as PIV with PKCS#11.
- **The SSH check only sees your agent.** You also need to review keys on disk, server-side `authorized_keys`, SSH CAs, host keys and keys registered with your git hosting.
- **Finding PGP keys is only the first step.** Treat encryption, signing and authentication subkeys separately, since their risk and retirement requirements differ.
- **Passkeys, PIV and attestation are out of scope.** And those are a big part of what a YubiKey does.

One small date correction: Google's official Chrome deadline is March 15, not March 17. Larson's article now references OpenSSH 10.6p2. If you played around with hybrid ML-DSA keys in OpenSSH 10.4, check the official release notes and regenerate those experimental keys before using the stable implementation.

To cover the device itself, add the following read-only checks, using a current version of [YubiKey Manager](https://docs.yubico.com/software/yubikey/tools/ykman/):

```sh
# Device and firmware
ykman info

# FIDO capabilities and discoverable credentials (may prompt for PIN)
ykman fido info
ykman fido credentials list --csv

# PIV configuration and individual slots
ykman piv info
ykman piv keys info 9a
ykman piv keys info 9c
ykman piv keys info 9d
ykman piv keys info 9e
ykman piv keys info f9

# OpenPGP card and local secret-key references
gpg --card-status
gpg --list-secret-keys --with-subkey-fingerprint

# SSH agent keys and algorithms supported by the client
ssh-add -L
ssh -Q key
```

A few caveats. PIV key metadata for individual slots depends on your firmware and CLI version. If you use the retired key management slots `82` through `95`, inspect those too. The FIDO credential list only includes discoverable credentials, so for non-discoverable WebAuthn and U2F credentials you'll need the relying parties' records. And `ssh -Q key` lists the algorithms your client supports, not the keys you own. None of these commands on its own proves you've accounted for every credential.

## What we still don't know

This advice will age. These five open questions will decide how quickly:

- **What the attack costs.** Every estimate of the cost so far is speculation, and operation counts alone don't tell you whether it's feasible.
- **Whether it's generic or curve-specific.** A general enough improvement in elliptic-curve discrete logarithms could hit P-256, Curve25519 and secp256k1. A curve-specific result might only hit some of them. Reviewing Ed25519 is prudent, not proof that it's broken.
- **Whether the work can be amortized.** An expensive one-time precomputation followed by cheap per-key recovery is a very different threat from an expensive attack against each key.
- **What Yubico says.** Its public beta documentation describes the next-generation hardware, but there's no production ship date or trade-in plan. I'd welcome a specific assessment of the advisory and what it means for existing devices.
- **What the FIDO ecosystem does.** ML-DSA passkeys are already showing up in software implementations, as [Corbado's survey](https://www.corbado.com/blog/are-passkeys-quantum-safe) documents, and Yubico is testing hardware support. The signal to watch for is broad production support for alternative algorithms across relying parties, browsers, clients and hardware authenticators, including attestation and credential retirement.

## The bigger lesson

For a lot of us, the YubiKey is still the right tool. But some of the math it's built on may no longer hold up.

Where you control the algorithm, moving off suspect 256-bit curves is a sensible interim step for high-value, long-lived keys. Where you don't, keep your hardware-backed authentication and get ready to migrate. And remember that neither P-384 nor RSA is the end goal. Both are still classical cryptography.

The lesson here isn't that hardware security keys have failed. It's that hardware-backed security and cryptographic agility are two different things. A secure element can do a great job of keeping a key inside the device, and still offer zero protection if the algorithm itself is broken mathematically.

So don't ditch your YubiKey. Audit what you're using it for.

## Sources

- NSA, [Immediate Actions to Push Toward Post-Quantum, PP-26-4956](https://www.aha.org/system/files/media/file/2026/12/national-security-agency-cybersecurity-advisory-immediate-actions-to-push-toward-post-quantum-december-2026.pdf)
- US government, [Joint encryption statement](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf)
- Google, [Keeping HTTPS Connections Safe in Chrome](https://blog.google/security/keeping-https-connections-safe-in-chrome/), December 3
- Mozilla, [Accelerating our post-quantum transition](https://blog.mozilla.org/en/mozilla/post-quantum-transition/), December 3
- Filippo Valsorda, [What to Make of the NSA Advisory](https://words.filippo.io/nsa-advisory/)
- Seth Larson, [How to find and upgrade 256-bit curve keys](https://sethmlarson.dev/how-to-find-and-upgrade-256-bit-curve-keys), December 4
- PostQuantum.com, [Accelerate, Don't Panic](https://postquantum.com/security-pqc/nsa-post-quantum-advisory/)
- Dead Neurons, [Interpreting the NSA Advisory](https://deadneurons.substack.com/p/interpreting-the-nsa-advisory/) (speculation, not confirmed attack costs)
- SECG, [SEC 1 v2.0](https://www.secg.org/sec1-v2.pdf), section 4.1.6
- W3C, [Web Authentication Level 3](https://www.w3.org/TR/webauthn-3/)
- OpenSSH, [Release notes](https://www.openssh.org/releasenotes.html)
- Yubico, [PQC Beta Program](https://www.yubico.com/pqc-beta-program/)
- Yubico, [Firmware overview](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-firmware-overview.html), [FIDO](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html), [PIV](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-piv.html), [OpenPGP](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-openpgp.html)
- Yubico, [Security advisory YSA-2024-03](https://www.yubico.com/support/security-advisories/ysa-2024-03/)
- Yubico, [YubiKey Manager documentation](https://docs.yubico.com/software/yubikey/tools/ykman/)
- Corbado, [Are Passkeys quantum safe?](https://www.corbado.com/blog/are-passkeys-quantum-safe)
