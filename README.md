# The Vault

This repository contains an encrypted snapshot of the complete tracked source at revision `e8e2103`.

## Decrypt the source

Download `the-vault-source.tar.gz.age` and use your separately supplied identity file with [age](https://github.com/FiloSottile/age).

```sh
age --decrypt -i The-Vault-decryption-key.txt -o the-vault-source.tar.gz the-vault-source.tar.gz.age
tar -xzf the-vault-source.tar.gz
```

Keep the identity file private.

SHA-256 of the encrypted archive

```
274a467cc366e4d60daca24cc1841ed87fbdce361c9775089a6e20feee2d09b7
```
