# Security Summary

**Reviewed Files**: 14 (`server.ts`, `firestore.rules`, `firebase-blueprint.json`, `src/firebase.ts`, `src/services/firestoreSync.ts`, `src/components/AdminView.tsx`, `src/components/CheckoutModal.tsx`, `src/components/ProductCard.tsx`, `src/components/ProductDetailView.tsx`, `src/components/HomeView.tsx`, `src/components/StaticViews.tsx`, `src/data/seed.ts`, `src/utils/security.ts`, `package.json`)
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| CSV Spreadsheet Safety | `src/components/AdminView.tsx` | 140 | Customer fields in the exported orders CSV were written without neutralizing formula prefixes (`=`, `+`, `-`, `@`) or escaping embedded quotes. | Medium | Fixed | Added `csvSafeCell()` in `src/utils/security.ts` to neutralize formula prefixes and escape quotes before creating the downloadable CSV. |
| Unsafe Image URLs in Rules | `firestore.rules` | 43 | `Product.image` accepted arbitrary strings without verifying scheme or size. | Medium | Fixed | Added `isSafeImageUrl()` allowing only `/assets/...`, `https://...`, or bounded raster `data:image/(png\|jpeg\|webp);base64,...` (blocking `javascript:` and SVG data URLs). |
| Missing Cart & Config Validation | `firestore.rules` | 64 | `storeConfig/{configId}` and `users/{uid}/cart/{itemKey}` lacked field, type, and size checks. | Medium | Fixed | Added `isValidStoreConfig()` and `isValidCartItem()` enforcing explicit types, bounded numbers, valid keys, and safe image URLs. |
| Unverified AI Image Route | `server.ts` | 109 | Added a new server-side garment image conversion endpoint that uses the paid Gemini API. | High | Fixed | Protected `/api/admin/convert-garment` with cryptographic Firebase ID token verification (`email_verified === true` and `aimer.blr@gmail.com`), magic-byte file checks, MIME allowlist, 5 MB cap, and rate limiting. |
| Broken Missing Garment Assets | `src/data/seed.ts` | 168 | Container restart had removed previously uploaded/generated rail images, causing 404 broken icons on the 3D rail. | High | Fixed | Regenerated all 7 transparent `580×760` wooden-hanger rail sprites plus matching editorial product photos under `public/assets/`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts` | `GEMINI_API_KEY` stays strictly on the server in `process.env`; never sent to the browser or prefixed with `VITE_`. |
| Admin Access Control | `firestore.rules`, `server.ts` | Both database rules and the image conversion API independently require a verified Google sign-in matching `aimer.blr@gmail.com`. |
| Upload Handling | `server.ts`, `src/utils/security.ts` | Accepts only JPEG/PNG/WebP, verifies real binary magic bytes, resizes safely, blocks SVG/script files, uses `execFile` (no shell execution), and cleans temp files in `finally`. |
| HTTP Security Headers | `server.ts` | Uses `helmet` (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production, `x-powered-by` disabled, and iframe/popup-compatible policies). |
| Dependencies | `package.json`, `bun.lock` | `bun audit` checked all 367 packages — **0 vulnerabilities found**. |
| Safe Rendering | `src/` | Zero instances of `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `document.write`. |
| Private Customer Data | `firestore.rules` | Addresses, wishlists, carts, profiles, and orders are strictly isolated to the signed-in owner or verified admin. |
| Production Payments Note | `src/components/CheckoutModal.tsx` | Checkout currently creates order records directly from the client. Before taking real customer money online, connect Razorpay/Stripe server-side signature verification webhooks so `paymentStatus: 'Paid'` is set only by the server after confirmed payment. |

## PoC Verification

### Unauthenticated or Non-Admin Call to `/api/admin/convert-garment`

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Sign-In / Admin Verification |
| Impact | High |
| Affected File | `server.ts:109` |
| Test Scenario | Sending `POST /api/admin/convert-garment` without a Bearer token, or with a regular customer's Google ID token. |

#### How It Was Fixed
Added `requireVerifiedAdmin` middleware that cryptographically verifies Firebase ID tokens using `firebase-admin/auth` and requires both `email_verified === true` and `email === 'aimer.blr@gmail.com'`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `POST /api/admin/convert-garment` | Enters `requireVerifiedAdmin` (`server.ts:109`) |
| 2 | Missing/invalid Bearer token fails `verifyIdToken` | Returns HTTP `401` immediately |
| 3 | Valid token from non-admin or unverified email fails email check | Returns HTTP `403` immediately |

#### Conclusion
**Fix Verified** - Only the verified store owner account can invoke the garment conversion API.

### Malicious File Disguised as Image Upload

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unrestricted File Upload / Command Injection |
| Impact | High |
| Affected File | `server.ts:242` |
| Test Scenario | Uploading an SVG containing `<script>` or renamed HTML/shell text with `mimeType: "image/png"` and shell metacharacters in `brandName`. |

#### How It Was Fixed
Enforced an explicit MIME allowlist (`image/jpeg`, `image/png`, `image/webp`), verified genuine binary magic bytes (`FF D8 FF`, `89 50 4E 47`, `RIFF..WEBP`), sanitized text labels, and invoked ImageMagick solely via `execFile` with randomized `crypto.randomUUID()` filenames inside `os.tmpdir()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives with `image/svg+xml` or spoofed PNG bytes | Rejected by `ALLOWED_MIME_TYPES` or `matchesImageMagicBytes` (`server.ts:238–252`) with HTTP `400` |
| 2 | Valid image processed by `knockoutBackgroundWithImageMagick` | Runs `execFile('convert', [...])` without a shell; temp files confined to `os.tmpdir()` and unlinked in `finally` |

#### Conclusion
**Fix Verified** - Disguised scripts, SVGs, and shell metacharacters cannot execute or escape the temp directory.

### CSV Formula Injection in Admin Order Export

#### Summary
| Field | Value |
|---|---|
| Issue Type | Spreadsheet Formula Injection |
| Impact | Medium |
| Affected File | `src/components/AdminView.tsx:140` |
| Test Scenario | Customer places order with name `=HYPERLINK("http://evil.example","Click")`. |

#### How It Was Fixed
Routed every CSV column through `csvSafeCell()`, which prefixes any value starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) and doubles internal quotes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Admin clicks Export Orders CSV | Calls `exportOrdersCSV()` |
| 2 | `customerName` passes through `csvSafeCell()` | Escaped to `"'=HYPERLINK(""http://evil.example"",""Click"")"` |

#### Conclusion
**Fix Verified** - Spreadsheet applications treat the exported cell as plain text instead of executing a formula.
