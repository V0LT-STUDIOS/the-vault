# The Vault

This repository contains an encrypted snapshot of the complete tracked source at revision `65619c7`.

## Decrypt the source

Download `the-vault-source.tar.gz.age` and use your separately supplied identity file with [age](https://github.com/FiloSottile/age).

```sh
age --decrypt -i The-Vault-decryption-key.txt -o the-vault-source.tar.gz the-vault-source.tar.gz.age
tar -xzf the-vault-source.tar.gz
```

Keep the identity file private.

SHA-256 of the encrypted archive

```
de92d70e77e56dc5ec69c1513ab2aed577e619ad2748f225b52cddc2818f83fd
```
