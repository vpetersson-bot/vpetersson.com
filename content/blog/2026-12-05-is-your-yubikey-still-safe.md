---
slug: is-your-yubikey-still-safe
title: "Is Your YubiKey Still Safe? Steelmanning the NSA Panic"
date: '2026-12-05T10:00:00Z'
draft: true
description: "Your YubiKey is still one of the best defenses against credential phishing you can buy. It also relies on cryptography that is suddenly under renewed scrutiny. Both things are true, and the gap between them is where the work is."
tags:
- security
- cryptography
- yubikey
- post-quantum
---

Your YubiKey is still one of the best defenses against credential phishing you can buy. It also relies on cryptography that is suddenly under renewed scrutiny. Both things are true, and the gap between them is where the work is.

## What happened this week

On December 2 the NSA urged operators of National Security Systems to accelerate the move to post-quantum cryptography. The advisory, [Immediate Actions to Push Toward Post-Quantum](https://www.aha.org/system/files/media/file/2026/12/national-security-agency-cybersecurity-advisory-immediate-actions-to-push-toward-post-quantum-december-2026.pdf) (PP-26-4956), came after [AI labs privately disclosed discoveries](https://www.securitymagazine.com/articles/102759-nsa-urges-immediate-transition-to-post-quantum-cryptography) affecting cryptography in use today. The trigger was not a reported breakthrough in quantum computing.

The same day, the NSA, CISA and the White House cyber office issued a [joint statement](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf) saying the advances do not constitute an immediate, widespread threat.

Nobody has publicly said what broke. So everyone is reading tea leaves. One of the more careful readings comes from Filippo Valsorda, who maintains Go's cryptographic libraries. His conclusion is that 256-bit elliptic curves are [likely broken or substantially weaker than previously believed](https://words.filippo.io/nsa-advisory/). If that interpretation is correct, P-256 and the Curve25519 family, including Ed25519, are among the algorithms worth reassessing.

P-256 is supported by every YubiKey 5 and is widely used for FIDO authentication. Newer firmware also supports Ed25519. The algorithms used by the other applications on the device depend on how they were provisioned.

So I did what I would want a vendor to do. I built the strongest case that YubiKeys are in trouble. Then I tried to break it.

## The steelman: your YubiKey is in trouble

Here is the best version of the alarm case. Seven points, with the evidence separated from the inference.

**1. The advisory points at your curves by omission.** Its inventory step singles out EdDSA and ECDH/ECDSA curves other than P-384 and P-521, alongside several other algorithm families. RSA is not among those examples. The advisory recommends RSA-3072 or P-384 as the baseline for roots when updating infrastructure, with a footnote acknowledging that RSA-2048 may be necessary for legacy support. There is no comparable exception for P-256. See pages 1–2 of the [original advisory](https://www.aha.org/system/files/media/file/2026/12/national-security-agency-cybersecurity-advisory-immediate-actions-to-push-toward-post-quantum-december-2026.pdf).

**2. The browser vendors are acting like it is real.** [Chrome intends to stop trusting P-256 CA keys](https://blog.google/security/keeping-https-connections-safe-in-chrome/) on March 15, 2027. That applies to root and intermediate CA keys, not a blanket ban on P-256, although Google also recommends moving server keys away from the curve. [Mozilla's cryptographers](https://blog.mozilla.org/en/mozilla/post-quantum-transition/) say they have not been told the nature of the discovery, but understand that there has been a substantial classical cryptanalytic advance. They describe a possible “immediate but narrow threat” to high-value targets. Browser vendors do not impose migration deadlines of this magnitude lightly.

**3. The attack appears to be classical.** That is Mozilla's understanding, not a published cryptanalytic result. One [outside analysis](https://deadneurons.substack.com/p/interpreting-the-nsa-advisory) speculates that an algorithm could beat Pollard's rho and reduce the work required against 256-bit curves from roughly 2^128 to somewhere between 2^64 and 2^85 operations. Those numbers are speculation, not measurements. Even 2^64 elliptic-curve operations would be an enormous computation. Whether such an attack is practical depends on the type of operation, memory, parallelism and whether precomputation can be reused across targets. None of that is public.

**4. Existing YubiKeys cannot be patched.** Yubico's [firmware manual](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-firmware-overview.html) confirms that the firmware cannot be updated after programming. We saw the consequences in 2024, when an [Infineon side-channel vulnerability](https://www.yubico.com/support/security-advisories/ysa-2024-03/) required replacement of affected devices for a hardware-level fix. The same limitation applies to adding new algorithms to existing YubiKey 5 devices. Yubico's next-generation PQC key uses a new secure element; existing owners will need new devices for its native PQC capabilities.

**5. The common algorithm is the weak spot, and you rarely get to choose.** FIDO2 on the YubiKey 5 supports P-256 across the series, Ed25519 from firmware 5.2 and P-384 from 5.6, according to [Yubico's technical manual](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html). The relying party offers acceptable algorithms and the client and authenticator negotiate a supported choice. As a user, you generally cannot force a website to create a P-384 passkey. Hardware support is only one part of the equation.

**6. Public keys are more exposed than the authentication model might suggest.** SSH and OpenPGP public keys are frequently published on purpose. WebAuthn credential public keys are stored by relying parties and may also appear in backups or logs. With ECDSA, a signature and its corresponding message can be used to recover candidate public keys ([SEC 1, section 4.1.6](https://www.secg.org/sec1-v2.pdf)). And if X25519 itself is weakened sufficiently, recorded TLS sessions that relied solely on X25519 key agreement could become decryptable later. A properly implemented hybrid ML-KEM key exchange is intended to address that confidentiality risk. Passkey registration and authentication traffic could therefore become relevant even without a breach of the relying party's database.

**7. Attestation is classical too.** Existing YubiKey attestation relies on classical cryptography. If the relevant attestation signing keys or their trust chains become forgeable, software could potentially masquerade as an approved hardware authenticator during registration. That would weaken enterprise policies that depend on attestation to enforce hardware-only enrollment. It would not automatically compromise every existing credential. Yubico's [next-generation beta](https://www.yubico.com/pqc-beta-program/) includes an updated attestation design intended to evolve with emerging FIDO standards.

Put together: the curves are suspect, existing devices cannot change, the ecosystem limits algorithm choice, and the hardware replacement is in beta. That is a real argument. I would not wave it away.

## Where the steelman breaks

The alarm case is strong on circumstantial evidence. It is weaker on what we actually know about the attack and its operational consequences.

**Nothing is published, and the continuity reading is credible.** The NSA does not explicitly name P-256 in the advisory. Its National Security Systems guidance already moved toward stronger classical algorithms in 2015. The new inventory list is also broader than a warning about 256-bit curves: it includes all EdDSA, despite Ed448 existing, and exempts P-521 from one inventory example even though P-521 is not in the advisory's CNSA 1.0 appendix. [The alternative reading](https://postquantum.com/security-pqc/nsa-post-quantum-advisory/) is that this is an accelerated version of an existing migration plan. That does not explain away the browser vendors' response, but it does caution against treating the inventory list as a disclosure of which algorithms have been broken.

**A YubiKey login is a signature, not an encrypted secret.** A captured WebAuthn assertion cannot simply be replayed against a fresh challenge. Unlike an encrypted archive, a historical login does not itself contain a secret that needs to remain confidential for decades. But if its signature algorithm becomes practically breakable, a captured public key — including one recoverable from an ECDSA assertion — could enable future impersonation. Migration requires enrolling a credential using an unaffected algorithm and explicitly removing trust in the old one. Re-enrolling on the same suspect curve is not a lasting fix.

**The public key matters, but it is not a security boundary.** WebAuthn does not ordinarily publish credential public keys the way SSH and OpenPGP often do. TLS protects authentication traffic in transit, and most relying parties do not publish their credential databases. That narrows some attack paths, but it is not a guarantee of secrecy. Nor can we assume the undisclosed attack requires an expensive computation for each key. A reusable precomputation or multi-target attack could change the economics considerably.

**“Narrow” is doing a lot of work.** Mozilla's assessment focuses on well-resourced state actors and high-value targets. If you are such a target, start assessing exposure now. For most people, credential phishing, session theft and account recovery abuse remain more immediate risks. FIDO2 provides excellent phishing resistance, but cannot generally prevent theft of an already authenticated session or bypass through weak recovery procedures. Giving up hardware-backed FIDO authentication today would sacrifice a proven defense in response to an unquantified risk.

**The hardware protection is not known to be broken.** Cryptanalysis of a public-key algorithm is different from extracting a private key from a secure element. The hardware can continue enforcing PIN and touch policies and preventing ordinary key export. But if an attacker can derive an equivalent private key mathematically, those physical protections no longer prevent forgery. Symmetric functions such as OTP and HMAC have no known direct exposure to the suspected elliptic-curve weakness.

So the steelman survives in a specific shape. It is not “YubiKeys are broken.” It is this: **long-lived credentials that depend on suspect 256-bit curves deserve a fresh risk assessment, especially where their public keys are readily available or the consequences of compromise are severe.**

## The audit, function by function

A YubiKey is several products in one shell. They do not share a risk profile. The following table describes conditional consequences if the suspected weakness turns out to be practical. It is not a list of demonstrated YubiKey vulnerabilities.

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

Algorithm support comes from Yubico's manuals for [FIDO](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html), [PIV](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-piv.html) and [OpenPGP](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-openpgp.html). OpenPGP ECC support begins with firmware 5.2.3. PIV supports RSA-3072 and RSA-4096 from firmware 5.7.

Four notes the table cannot carry.

**Encryption has a harvest-now problem.** Moving to P-384 or RSA-4096 may reduce exposure to the suspected classical attack, but neither algorithm is post-quantum. Long-lived confidential data ultimately needs an appropriate PQC or hybrid encryption scheme. Re-encrypting data protects copies you still control; it cannot protect ciphertext already captured by someone else. Retain old decryption keys securely until historical data and backups have been migrated or their retention requirements have expired.

**Signing keys have a backdating problem.** If your release key becomes forgeable, an attacker can sign a malicious artifact and claim it is old. Independently trusted timestamps and transparency logs can help establish that a signature or artifact existed before a compromise, provided those systems and their own trust anchors remain secure. A bare signature on a tarball does not. Rotating a release key is also insufficient if verifiers still accept the old one. Firmware signing and Secure Boot trust anchors may deserve even higher priority than personal encryption keys because of their blast radius and difficulty of replacement.

**SSH is the awkward one.** [OpenSSH 10.6](https://www.openssh.org/releasenotes.html) supports hybrid ML-DSA/Ed25519 authentication using `ssh-mldsa44-ed25519`. The existing FIDO-backed SSH key types remain `ed25519-sk` and `ecdsa-sk`. A P-384 or RSA key in a YubiKey PIV slot is an interim hardware-backed alternative via compatible PKCS#11 middleware. Generate it on the device, configure appropriate PIN and touch policies, and test the client and server before retiring the old credential. PIV and FIDO do not offer identical security properties. Also, SSH key exchange and authentication are separate: an SSH session can already use hybrid post-quantum key exchange while still authenticating with classical keys.

**Your firmware decides your options.** Below 5.7 you have no RSA-3072 or RSA-4096 in PIV. Below 5.6 you have no P-384 in FIDO2. Existing YubiKey 5 firmware cannot be updated to add ML-DSA. And algorithm support on the device does not imply support in the application using it.

## What to do now

Do not pull your YubiKeys. Do not go back to TOTP just because of the advisory. Work through the following, prioritizing exposure, blast radius, data lifetime and the difficulty of replacement.

1. **Inventory.** Find your 256-bit curve keys, on the device and off it. Include the algorithms used by the protocols, certificates and trust chains around them.
2. **Prioritize long-lived encryption and critical trust anchors.** For exposed OpenPGP encryption and PIV key management keys, consider P-384 or RSA-4096 as an interim mitigation, and plan a genuine PQC migration. Re-encrypt data you control where appropriate. Treat firmware and release signing roots as high priority when they have broad downstream impact.
3. **Rotate exposed signing keys.** Update the systems that verify signatures, not just the systems that produce them. Preserve independent evidence of historical signatures where needed.
4. **Review production SSH.** Move high-value access off suspect curves where a compatible alternative is available. Prefer hybrid ML-DSA authentication where supported, or PIV-backed P-384/RSA if hardware isolation is required. Test new access before revoking old keys. Ensure key exchange is addressed separately.
5. **Keep passkeys.** Maintain two enrolled hardware keys where possible. Plan to enroll unaffected credentials when your providers and hardware support them. Explicitly revoke obsolete credentials after a successful migration. High-risk organizations should assess additional independent authentication controls in the meantime.
6. **Review large hardware orders.** Yubico's [post-quantum key has been in public beta since November 3](https://www.yubico.com/pqc-beta-program/), and is not intended for production use. Defer discretionary fleet purchases if practical, but do not delay deployment of phishing-resistant MFA where it is needed today. Ask vendors about migration timelines and replacement options.
7. **If you run a login system,** test ML-DSA support across your relying party, browsers, clients and authenticators. Prefer it in WebAuthn algorithm parameters where you can correctly verify it, with ES256 as a compatibility fallback where appropriate. Validate the negotiated algorithm and account for larger public keys and signatures. Keep track of which credentials use which algorithm so you can retire the fallback later.

## Start with Seth Larson's one-liners, then go further

For step 1, Seth Larson's [How to find and upgrade SSH and PGP keys using P-256, ED25519, and Curve25519](https://sethmlarson.dev/how-to-find-and-upgrade-256-bit-curve-keys), published December 4, is a good starting point. His two commands identify suspect SSH keys loaded into the agent and OpenPGP keys in the local keyring, while filtering out hybrid post-quantum keys.

His fallback advice is sensible: hybrid ML-DSA for SSH where supported, P-384 otherwise, or RSA-4096 as a stopgap. He suggests a roughly three-month migration window rather than treating this as a drop-everything event. That is a reasonable planning horizon for many ordinary deployments, not a universal safety deadline.

It is a starting point for a laptop, not a complete YubiKey audit:

- **Hardware keys need special treatment.** OpenSSH's FIDO-backed key types cannot be switched to P-384 by changing the key-size option. A YubiKey-backed P-384 SSH credential needs a different interface, such as PIV with PKCS#11.
- **The SSH check only sees your agent.** Keys on disk, server-side `authorized_keys`, SSH CAs, host keys and keys registered with git hosting services also need to be reviewed.
- **PGP detection is only the first step.** Separate encryption, signing and authentication subkeys because their risk and retirement requirements differ.
- **Passkeys, PIV and attestation are out of scope.** Those are significant parts of what a YubiKey does.

One date correction: Google's official Chrome deadline is March 15, not March 17. Larson's article now references OpenSSH 10.6p2. If you experimented with hybrid ML-DSA keys in OpenSSH 10.4, consult the official release notes and regenerate those experimental keys before using the stable implementation.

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

Individual PIV key metadata depends on the firmware and CLI version. Inspect retired key management slots `82` through `95` if you use them. The FIDO credential list only includes discoverable credentials; non-discoverable WebAuthn and U2F credentials require relying-party records for inventory. And `ssh -Q key` reports supported algorithms, not keys you own. None of these commands alone establishes that every credential has been accounted for.

## What we still do not know

This verdict has an expiry date. Five open questions decide when.

- **What the attack costs.** Every estimate of the undisclosed attack's cost is speculative. Operation counts alone are insufficient to establish feasibility.
- **Whether it is generic or curve-specific.** A sufficiently general improvement in elliptic-curve discrete logarithms could affect P-256, Curve25519 and secp256k1. A curve-specific result might affect only a subset. Treating Ed25519 as a candidate for review is prudent, not proof that it is broken.
- **Whether the work can be amortized.** Expensive one-time precomputation followed by cheap individual key recovery would be a very different threat from an expensive attack against each key.
- **What Yubico says.** Its public beta documentation describes the next-generation hardware, but does not provide a production ship date or a trade-in plan. A specific assessment of the advisory and its implications for existing devices would be welcome.
- **What the FIDO ecosystem does.** ML-DSA passkeys are already emerging in software implementations, as documented in [Corbado's survey](https://www.corbado.com/blog/are-passkeys-quantum-safe). Yubico is testing hardware support. The practical signal to watch is broad production support for alternative algorithms across relying parties, browsers, clients and hardware authenticators, including attestation and credential retirement.

## The bigger lesson

The YubiKey is still the right tool for many of us. But some of the mathematical assumptions underpinning it may no longer hold.

Where you control the algorithm, moving away from suspect 256-bit curves is a prudent interim measure for high-value, long-lived keys. Where you do not, keep your hardware-backed authentication and prepare for migration. Neither P-384 nor RSA is the end goal: both remain classical cryptography.

The lesson here is not that hardware security keys have failed. It is that hardware-backed security and cryptographic agility are two different things. A secure element can do an excellent job of keeping a key inside the device while offering no protection against a mathematical break of the algorithm itself.

Don't ditch your YubiKey. Audit what you're using it for.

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
