# The Vault

This repository contains an encrypted snapshot of the complete tracked source at revision `3807ad4`.

## Decrypt the source

Download `the-vault-source.tar.gz.age` and use your separately supplied identity file with [age](https://github.com/FiloSottile/age).

```sh
age --decrypt -i The-Vault-decryption-key.txt -o the-vault-source.tar.gz the-vault-source.tar.gz.age
tar -xzf the-vault-source.tar.gz
```

Keep the identity file private.

SHA-256 of the encrypted archive

```
b64a61727c35ba4c3c978d4ca70c738c5ffda8395dec7a6e17a202617d4dbbb0
```
