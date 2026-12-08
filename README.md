# The Vault

This repository contains an encrypted snapshot of the complete tracked source at revision `230e588`.

## Decrypt the source

Download `the-vault-source.tar.gz.age` and use your separately supplied identity file with [age](https://github.com/FiloSottile/age).

```sh
age --decrypt -i The-Vault-decryption-key.txt -o the-vault-source.tar.gz the-vault-source.tar.gz.age
tar -xzf the-vault-source.tar.gz
```

Keep the identity file private.

SHA-256 of the encrypted archive

```
31c3ec860a3236e0991390e78984ffd968ff909305a64895a436437c426fa031
```
