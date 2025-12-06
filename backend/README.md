
# Authentication vs Authorization

# Authentication (AuthN): "Who are you?"
- Verifying identity
- Login process
- Proving you are who you claim to be

# Authorization (AuthZ): "What can you do?"
- Permission checking
- Access control
- Determining what actions you're allowed to perform

# Example:
```
1. User logs in with email/password --> Authentication
2. User tries to delete another user --> Authorization check

 - Is user logged in? (authenticated)
 - Is user an admin? (authorized)

```

# Session-based vs Token-based Authentication

# Session-based (Traditional):
```
Client -> login -> Server creates session -> Store in database -> Send session ID cookie
Client -> Request with cookie -> Server looks up session in database -> Respond
```

# Token-based (Modern - JWT):
```
Client -> Login -> Server creates JWT -> Send token to client
Client -> Request with token in header -> Server validates token -> Respond
```

# Why JWT for APIs:
```
- Stateless (no server-side storage)
- Scalable (works accross multiple servers)
- Cross-domain friendly
- Contains user information (payload)
- Industry standard for SPAs and mobile apps

# JWT Structure
```

eyJhasdfojlksdlasl238423lkjsdf982239482983iyu8732


# Header: Algorithm and token type
```js
{
    "alg": "HS256",
    "typ": "JWT"
}
```

# Payload: User data and claims
```js
{
    "id", 1,
    "name": "John Doe",
    "role": "admin",
    "iat": 151223412,
    "exp": 154235234
}
```

# Hashing, Encryption, Encoding

1. Hashing
- Data integrity and authentication
- Irreversible (one-way)
- No (Key Required)

2. Encryption
- Data confidentiality
- Reversible (two-way) with a key
- Yes (Key Required)

3. Encoding
- Data format compatibility
- Reversible (two-way) without a key
- No (Key Required)

```js
HMACSHA256(
    base64UrlEncode(header) + "." + base64UrlEncode(payload), secret
)
```


AccessToken:
"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJqb2huQHRlc3RtYWlsLmNvbSIsInJvbGUiOiJ1c2VyIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNzY0ODM2NTM2LCJleHAiOjE3NjQ5MjI5MzYsImF1ZCI6IndlYmN1YmUtY2xpZW50IiwiaXNzIjoid2ViY3ViZS1hdXRoLWFwaSJ9.hLsFT1WmauBeTQqqmbPdwaZxeAR_buMwSWCpAieuf-w"

eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJqb2huQHRlc3RtYWlsLmNvbSIsInJvbGUiOiJ1c2VyIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNzY0ODM3MTc1LCJleHAiOjE3NjQ5MjM1NzUsImF1ZCI6IndlYmN1YmUtY2xpZW50IiwiaXNzIjoid2ViY3ViZS1hdXRoLWFwaSJ9.3ggyQinZckGE0mO1fYVVr0gEy3eB67Caf5Wau3MzIQk

eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJqb2huQHRlc3RtYWlsLmNvbSIsInJvbGUiOiJ1c2VyIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNzY0ODM3MzkyLCJleHAiOjE3NjQ5MjM3OTIsImF1ZCI6IndlYmN1YmUtY2xpZW50IiwiaXNzIjoid2ViY3ViZS1hdXRoLWFwaSJ9.Rk3lxRe9til2d9fWj8f_vtb1-T-660PXSlb4RZrDgo8

RefreshToken:
"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidG9rZW5WZXJzaW9uIjoxNzY0ODM2NTM2Mzc2LCJpYXQiOjE3NjQ4MzY1MzYsImV4cCI6MTc2NTQ0MTMzNiwiaXNzIjoid2ViY3ViZS1hdXRoLWFwaSJ9.-bdpnyUYQr1Swmr12Rz2cWojY-248Nuybms1hgx9CTY"

eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidG9rZW5WZXJzaW9uIjoxNzY0ODM3MTc1MDk4LCJpYXQiOjE3NjQ4MzcxNzUsImV4cCI6MTc2NTQ0MTk3NSwiaXNzIjoid2ViY3ViZS1hdXRoLWFwaSJ9.xbm8bdIirY6z1388A3SUBZhbB8ePaVEjPRuAA7EIgEE

eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidG9rZW5WZXJzaW9uIjoxNzY0ODM3MzkyMDczLCJpYXQiOjE3NjQ4MzczOTIsImV4cCI6MTc2NTQ0MjE5MiwiaXNzIjoid2ViY3ViZS1hdXRoLWFwaSJ9.QJYEWbKOFqyCm-saLG7A8Ly1hPThuA8RbWe576A6NsQ