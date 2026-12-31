# Sosmio (Meta app "Jawabin Testing") — App Review packet

**Status:** draft, not submitted. **Target:** https://sosmio.my.id · Meta app `1128649916573434` · Facebook Login for Business
(system-user token, Instagram account asset). Video script: [`meta-review-video-script.md`](meta-review-video-script.md).
Submission and any launch each need the owner's explicit approval.

Requirements below were read from Meta's documentation on 2026-12-24:
[submission guide](https://developers.facebook.com/docs/app-review/submission-guide),
[permissions](https://developers.facebook.com/docs/permissions),
[Instagram App Review](https://developers.facebook.com/docs/instagram-platform/app-review).

## 1. Answers to paste

### App description

> Sosmio is a web app for people who manage Instagram professional accounts: social media managers, creators and small businesses.
> The account owner signs in to Sosmio, connects their own Instagram professional account, and sees the comments and direct messages
> waiting for an answer in one place. The owner replies by hand, or writes rules that answer common questions such as price or opening
> hours. When the owner answers a conversation, the rules stop there for one hour. Sosmio does not contact people who have not
> interacted with the account first, and it does not sell data or use it for advertising.

### `instagram_basic`

> Sosmio uses instagram_basic to read the ID, username, name and profile picture of the Instagram professional account the owner
> connects. They are used on the Account Integration page, so the owner can confirm the right account is connected, and in the rule
> form, where the owner chooses which account a rule applies to. The account ID is also used to match incoming comments and messages
> to the correct account. Without this permission the owner could not tell which account is connected.

### `instagram_manage_comments`

> Sosmio uses instagram_manage_comments to show the comments customers leave on the connected account's posts and to publish the
> owner's replies. On the Inbox page the owner reads a new comment, clicks Reply, writes an answer and clicks Send; the reply
> appears on Instagram under that comment. The owner can also write a rule that replies to comments, or hides comments that contain
> keywords the owner chose, such as spam. Sosmio only handles comments on the connected account's own content and never deletes them.

### `instagram_manage_messages`

> Sosmio uses instagram_manage_messages to show direct messages customers send to the connected account and to send the owner's
> replies. Under Inbox → DMs the owner opens a conversation, reads the message and replies. The owner can also write a keyword
> rule that answers common questions, and can turn it off at any time. A rule can also send one private reply to a person who
> commented on the business's post. If the owner turns it on, a rule can ask for an email or phone number before sending a link, and
> send one reminder about an unopened link inside the 24-hour window. Anyone who sends STOP gets no more automatic messages. Sosmio only messages people who commented on or messaged the business first, and the reply box is
> disabled once the 24-hour window closes. Sosmio does not send bulk or promotional messages.

### `public_profile`

Meta's Facebook Login for Business page says Advanced Access to `public_profile` is required before external users can log in. If
the dashboard asks for a reason:

> Sosmio uses public_profile only as part of Facebook Login for Business, so a business owner can authorize Sosmio to access the
> Instagram professional account they choose.

### If asked about AI

> AI replies are optional and off by default. They run only if the owner adds their own API key for an AI provider and writes an AI
> rule. The text of the message being answered is then sent to the provider the owner selected.

## 2. Reviewer instructions to paste

Replace the bracketed part first. Put credentials only in Meta's credential fields, never in this file.

> 1. Open https://sosmio.my.id/login and select "en" at the top right for English.
> 2. Log in with the Sosmio test credentials provided. This is an email and password login, not a Meta login.
> 3. Open Account Integration. The Instagram account @[demo account] is already connected. To test the permission flow, click
>    Connect Instagram and choose a business and an Instagram professional account you manage.
> 4. instagram_basic: the username, name and profile picture appear on Account Integration.
> 5. instagram_manage_comments: from another Instagram account, comment on a post of the connected account. Open Inbox, reload the
>    page, click Reply, write an answer and click Send. The reply appears on Instagram.
> 6. instagram_manage_messages: from another Instagram account, send a direct message to the connected account. Open Inbox → DMs,
>    select it, write a reply and click Send. The reply arrives in Instagram.
> 7. Optional: rules pause for one hour in a conversation you answered by hand, so first click "Hand back to the bot" there. Then open
>    Automation, click New rule, set Reply to "Direct messages", enter a keyword and a reply, turn on Active and save. Send a message
>    containing the keyword to receive the automatic reply.

## 3. Data handling questions: facts

Meta may ask these after business verification. The owner answers; these are the facts to answer from.

| Topic | Fact |
| --- | --- |
| Responsible person | Danu Luwih Budiarto, Indonesia. Use the name and office address exactly as printed on the NIB |
| Database and login | Supabase, region Tokyo, Japan (`ap-northeast-1`) |
| Application hosting | Vercel; the API answered from Washington, D.C. (`iad1`) on 2026-12-24 |
| Account email | Resend sends confirmation and reset emails to Sosmio users; no Instagram data |
| AI provider | Only if the owner of an account configures one with their own key; none is configured today |
| Security | Instagram tokens and AI keys encrypted; per-user database access rules; HTTPS |
| Deletion | Self-service in Settings → Profile, or by email within 30 days: https://sosmio.my.id/data-deletion?lang=en |
| Legal pages in English | https://sosmio.my.id/privacy?lang=en and https://sosmio.my.id/terms?lang=en |
| Contact details | Optional: a rule may ask the person for an email or phone number after they tap a button; the typed answer is stored for that account owner only and never sent to Meta |
| Sale or advertising use | None |

Do not guess answers about requests from public authorities or formal security certification; the owner must answer those.

## 4. Evidence so far

| Permission | Real evidence |
| --- | --- |
| `instagram_basic` | Account connected through `sosmio.my.id` on 2026-12-23; username and scopes read back. |
| `instagram_manage_comments` | 2026-11-16, delivery 6: comment from another account stored; manual reply visible on Instagram. 2026-12-26, delivery 30: a keyword rule replied automatically. |
| `instagram_manage_messages` | 2026-12-23, delivery 22: DM stored, keyword rule replied in about four seconds, and a manual reply was sent, all confirmed by the owner. |

Internal: DMs did not arrive in November and the cause was never established. AI replies have never run against a real provider. On 2026-12-26 a real comment from
another account got an automatic public reply and a DM; Meta accepted both. The same day on `@dapur.motion`, a rule for one
post waited 10 seconds, replied, sent a DM with a button, and sent the link about two seconds after the tap; the owner confirmed the link opens.
Hiding a comment and story-reply rules are still unproven on Instagram; prove each before recording it.

## 5. Open before submission

1. **Business verification.** Submitted on 2026-12-27 with the NIB. Read on 2026-12-30: Meta needs more information, because the
   document does not prove the phone number. See [`meta-business-verification.md`](meta-business-verification.md).
2. **Demo account.** Reviewers need a working login. The owner's account holds real customers' DMs, so do not share it. One Instagram
   account can belong to only one Sosmio user, so the reviewer login needs its own Instagram Business account. Candidate:
   `@dapur.motion`: accepted as Instagram Tester on 2026-12-26, and the Sosmio demo user exists. It is **not connected**: Meta's
   account picker for the owner's Facebook (Danu Budiarto) lists only `danubudiarto` and `indo.explained`, because this account belongs to
   the portfolio "Dapur Motion" (`2115357989116474`). Meta's login dialog requires full control of the portfolio, so the
   owner's Facebook was given it. **Connected to the Sosmio demo user on 2026-12-26**; webhook fields and scopes were read back. This account is
   also used for selling: new customer DMs will be visible to reviewers. A real comment, DM and button tap were proven on it the same day. Still open: one manual reply to a typed DM.
3. **Recent API calls.** Meta wants one successful call per permission within 30 days before submission, and logging can take two days.
   Rules replied to a comment and sent a DM on 2026-12-26. The last comment reply by hand was 2026-11-16; recording video 2 renews it.
4. **Page permissions: not forced by the login configuration.** Meta's reference lists Page permissions as dependencies, but creating a
   configuration with the Instagram permissions on 2026-12-26 added none of them. Sosmio does not request or use them. The App Review form
   itself has not been opened yet; check it there too.
5. **Access verification is not needed.** Meta's [page](https://developers.facebook.com/docs/development/release/access-verification)
   says it is no longer required (read 2026-12-24). Business verification still is.
6. **Reference text mismatch.** Meta's entry for `instagram_manage_comments` describes publishing a photo, which belongs to another
   permission. Follow whatever the submission form itself asks.
7. **Legal pages: English versions added on 2026-12-31.** Use the `?lang=en` links in the form; the texts live in `src/legal.js`.
8. **Safe Browsing.** Run `python3 scripts/review-readiness.py` right before submitting. The new domain was still code 6 (no verdict)
   on 2026-12-23. Stop if any browser warning appears.
9. **Do not change app settings after submitting**; Meta says that may require another review.
10. **Publishing is a separate request.** Scheduled posts use `instagram_content_publish` through a second login configuration ("Sosmio
    Posting"). Keep it out of the first submission; it needs its own description and recording once a real post has been published.
