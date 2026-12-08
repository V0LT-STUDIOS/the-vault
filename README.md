# The Vault

This repository contains an encrypted snapshot of the complete tracked source at revision `da579a0`.

## Decrypt the source

Download `the-vault-source.tar.gz.age` and use your separately supplied identity file with [age](https://github.com/FiloSottile/age).

```sh
age --decrypt -i The-Vault-decryption-key.txt -o the-vault-source.tar.gz the-vault-source.tar.gz.age
tar -xzf the-vault-source.tar.gz
```

Keep the identity file private.

SHA-256 of the encrypted archive

```
4918f08f549d9d813193c8a61818e3039b7406e0f30e519f26b89aca69b508a9
```
