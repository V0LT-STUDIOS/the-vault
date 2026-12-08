# The Vault

This repository contains an encrypted snapshot of the complete tracked source at revision `ffb8c8b`.

## Decrypt the source

Download `the-vault-source.tar.gz.age` and use your separately supplied identity file with [age](https://github.com/FiloSottile/age).

```sh
age --decrypt -i The-Vault-decryption-key.txt -o the-vault-source.tar.gz the-vault-source.tar.gz.age
tar -xzf the-vault-source.tar.gz
```

Keep the identity file private.

SHA-256 of the encrypted archive

```
7bd019b4aa03756ad3c772cb3752e9c8ea43ca740a8ea7b315475b0778e8f1d6
```
