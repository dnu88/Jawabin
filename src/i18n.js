import { ref } from 'vue'
import en from './locales/en.json'
import id from './locales/id.json'

const messages = {
  en: {
    ...en,
    displayName: { label: 'Display name', save: 'Save name', saved: 'Display name saved', invalid: 'Enter a name of 1–80 characters.' },
    feature: {
      menu: {
        dashboard: 'Home', assistant: 'AI Assistant', report: 'Report', inbox: 'Inbox', comment: 'Comments',
        conversation: 'DMs', contact: 'Contacts', liveContent: 'Live Content',
        automation: 'Automation', schedule: 'Schedule', template: 'Automation Template',
        account: 'Account Integration', operator: 'Operator Account', contentTikTok: 'Content TikTok',
        contentThreads: 'Content Threads', storage: 'Storage', affiliate: 'Affiliate', setting: 'Setting',
      },
      sidebar: { collapse: 'Collapse sidebar', expand: 'Expand sidebar', theme: 'Dark mode', language: 'Language', more: 'More' },
      soon: 'This page is not built yet.',
    },
    common: { cancel: 'Cancel', confirm: 'Confirm', close: 'Close' },
    danger: {
      title: 'Delete account', hint: 'Removes your Sosmio account and everything stored for it: connected Instagram accounts and their access tokens, comments, messages, rules, AI settings and history. This cannot be undone.',
      button: 'Delete account', modal: 'Delete your account?', label: 'Type {email} to confirm', mismatch: 'That does not match your account email',
      confirm: 'Delete permanently', cancel: 'Cancel', toast: 'Your account and data were deleted',
    },
    account: {
      title: 'Account Integration', hint: 'The social accounts Sosmio reads comments from', connect: 'Connect Instagram',
      note: 'Only Instagram professional accounts (Business or Creator) can be connected.',
      empty: { title: 'No accounts yet', message: 'Connect an Instagram account to start receiving its comments here.' },
      since: 'Connected {time}', remove: 'Disconnect',
      token: {
        ok: 'Access valid until {date}', soon: 'Access ends {date} ({days} day left). | Access ends {date} ({days} days left).',
        expired: 'Access expired on {date}. Replies are not being sent.',
        reconnect: 'Reconnect', keep: 'No need to disconnect first; your rules are kept.',
      },
      alert: { title: 'Disconnect this account?', message: 'Comments from @{name} stop coming in, its stored comments and scheduled posts are deleted, and the automation rules written for it are removed.' },
      toast: { connected: '@{name} connected', removed: 'Account disconnected' },
      webhook: {
        ok: 'Webhook active ({fields})', repaired: 'Webhook re-subscribed ({fields})', missing: 'Webhook not subscribed',
        failed: 'Webhook check failed: {message}', check: 'Check now',
        creator: 'Account type {type}: Instagram messaging needs a Business account',
      },
    },
    comment: {
      hint: 'Comments from your connected accounts',
      filter: { all: 'All', pending: 'Pending', resolved: 'Replied', ignored: 'Ignored' },
      empty: 'No comments here', reply: 'Reply', placeholder: 'Write a reply…', send: 'Send', ignore: 'Ignore', reopen: 'Reopen',
      by: { rule: 'Replied by a rule', ai: 'Replied by AI', manual: 'Replied by you' },
      failed: 'Automation failed: {message}', toast: 'Reply sent', dm: 'DM sent: {text}', hidden: 'Hidden on Instagram',
    },
    schedule: {
      title: 'Schedule', hint: 'Prepare posts and let Sosmio publish them on time', create: 'New post', edit: 'Edit post', remove: 'Delete', view: 'View on Instagram', noCaption: 'No caption',
      permission: 'Publishing needs one extra permission from Instagram. Your replies and rules keep working.', allow: 'Allow publishing',
      tab: { upcoming: 'Upcoming', published: 'Published' }, kind: { post: 'Post or reel', story: 'Story' },
      status: { draft: 'Draft', scheduled: 'Scheduled', preparing: 'Preparing', ready: 'Ready', publishing: 'Publishing', published: 'Published', failed: 'Failed' },
      empty: { upcoming: 'Nothing scheduled yet', published: 'Nothing published from Sosmio yet' },
      alert: { title: 'Delete this post?', message: 'It will not be published.', published: 'It is only removed from this list. The post stays on its platform.' },
      toast: { saved: 'Post scheduled', many: 'Scheduled for {count} accounts', draft: 'Draft saved' },
      form: {
        kind: 'Type', account: 'Account', accounts: 'Publish to', each: 'Each account gets its own post, which you can edit or delete separately.', files: 'Images and videos', addFile: 'Add file', removeFile: 'Remove file', earlier: 'Move left', later: 'Move right',
        filesHint: { post: 'One image, one video (becomes a reel), or 2 to 10 files for a carousel. Videos up to 300 MB.', story: 'One image or video. Vertical 9:16 fits best. Videos up to 100 MB and 60 seconds.' },
        shape: 'One image is very tall or very wide. Instagram may refuse it; 4:5, 1:1 and 1.91:1 are safe.',
        caption: 'Caption', count: '{length}/2200 characters · {hashtags}/30 hashtags', firstComment: 'First comment (optional)',
        rule: 'Automatic replies for this post (optional)', noRule: 'None', ruleHint: 'A copy of this rule is switched on for the new post as soon as it is published.',
        time: 'Publish at (your device time)', draft: 'Save draft', save: 'Schedule', draftOnly: '{accounts} has not allowed publishing yet. Untick it, or save a draft.',
        needAccount: 'Choose at least one account', needTime: 'Choose a date and time', needFile: 'Add an image or a video', past: 'Choose a time in the future',
        oneFile: 'A story holds one file', storySize: 'A story video can be 100 MB at most', tenFiles: 'A post holds 10 files at most', hashtags: 'Use 30 hashtags at most',
        bad: { video: 'Use an MP4 or MOV video', size: 'The video is larger than 300 MB', image: 'This image cannot be read. Try JPEG or PNG.' },
      },
    },
    youtube: {
      connect: 'Connect YouTube', hint: 'YouTube: exactly one video. The first line becomes the title (100 characters), the whole caption the description. It is uploaded privately and made public on time.',
      noStory: 'YouTube has no stories', oneVideo: 'YouTube needs exactly one video', needTitle: 'YouTube needs a caption; its first line becomes the title',
      longTitle: 'The first line is the YouTube title and holds 100 characters at most', brackets: 'YouTube does not accept < or > in the text',
    },
    facebook: {
      connect: 'Connect Facebook Page', hint: 'Facebook: text, up to 10 images, or one video (3 to 90 seconds, becomes a reel). No stories yet.',
      noStory: 'Stories are not supported for Facebook yet', mixed: 'A Facebook post holds images or one video, not both',
    },
    threads: {
      connect: 'Connect Threads', checked: 'New replies are checked every few minutes', demo: 'Threads needs a signed-in account', view: 'View post',
      hint: 'Threads: up to 500 characters, files are optional, no stories.', noStory: 'Threads has no stories', tooLong: 'A Threads post holds 500 characters at most', empty: 'Write something or add a file',
    },
    report: {
      title: 'Report', hint: 'Every action your rules took', empty: 'No automated actions yet', rule: 'Rule: {name}',
      filter: { all: 'All', success: 'Sent', failed: 'Failed' }, action: { reply: 'Comment reply', dm: 'Direct message', hide: 'Comment hidden' },
      channel: { comment: 'from a comment', chat: 'from a DM', story: 'from a story reply', mention: 'Story mention' },
    },
    platformError: {
      fetch: 'Meta could not fetch the file. Try scheduling it again.',
      expired: 'The upload expired before it was published. Schedule it again.',
      busy: 'The platform is having trouble. Try again in a few minutes.',
      upload: 'The video could not be processed. Export it again as MP4 or make it smaller.',
      video: 'This video format is not supported. Use MP4 or MOV.',
      imageSize: 'The image is larger than 8 MB. Use a smaller one.',
      imageFormat: 'This image format is not supported. Use JPG.',
      ratio: 'The image is too tall or too wide. Keep it between 4:5 and 1.91:1.',
      caption: 'The caption is too long. The limit is 2,200 characters, 30 hashtags and 20 @mentions.',
      carousel: 'A carousel needs 2 to 10 photos or videos.',
      mentions: 'Too many @mentions. The limit is 20.',
      daily: 'This account reached Instagram\'s daily posting limit. Try again tomorrow.',
      restricted: 'Instagram restricted this account. Open the Instagram app and finish what it asks for.',
      blocked: 'Instagram held this back as possible spam. Check your profile before trying again.',
      window: 'More than 24 hours have passed since their last message, so Instagram no longer allows a reply.',
      unreachable: 'This person cannot receive messages right now.',
      reconnect: 'The connection expired. Connect this account again in Account Integration.',
      unsure: 'The result was not confirmed. Check your profile before trying again.',
      file: 'The file is no longer available. Upload it again.',
      late: 'It took too long and the scheduled time passed. Schedule it again.',
    },
    contact: {
      title: 'Contacts', hint: 'People who commented on or messaged your accounts', empty: 'No contacts yet',
      search: 'Name, tag, email or note', find: 'Search', comments: '{count} comments', chat: 'Open DM',
      open: 'Contact', export: 'Export CSV', stage: 'Stage', tags: 'Tags, separated by commas', email: 'Email', phone: 'Phone number', note: 'Note', saved: 'Contact saved', dmStopped: 'Asked for no more automatic DMs',
      stages: { all: 'Everyone', due: 'Due today', new: 'New', talking: 'Talking', interested: 'Interested', won: 'Customer', lost: 'Not buying' },
      followUp: 'Remind me to get back to them', followUpNote: 'What about?', followUpHint: 'You see this on Home when the time comes. Nothing is sent by itself.', followUpDone: 'Done, clear the reminder', followUpAt: 'Get back on {time}',
    },
    queue: {
      title: '{count} waiting for you', done: 'Everyone has an answer', answered: '{count} automatic replies sent in the last 24 hours',
      empty: 'The queue is empty. The bot keeps answering, and whatever it cannot handle appears here.', filter: 'Show account',
      comment: 'Comment on @{account}', chat: 'DM to @{account}', finish: 'Done', failed: 'The queue could not be loaded.', followUps: '{count} contact(s) to get back to', next: 'Next post: {time}, {count} account(s)',
    },
    dashboard: {
      card: {
        today: 'Comments today', todayHint: 'Comments received since midnight',
        week: 'Comments this week', weekHint: 'The last seven days, today included',
        pending: 'Waiting for a reply', pendingHint: 'Open the comment inbox to answer them',
        auto: 'Answered automatically', autoHint: '{auto} of {replied} replies came from a rule or AI',
        tokens: 'AI tokens this week', tokensHint: '{total} tokens used all time',
        accounts: 'Connected accounts', accountsHint: 'Instagram accounts that feed comments',
      },
      empty: { title: 'No account connected yet', message: 'Connect an Instagram account so comments start arriving.' },
      retry: 'Try again',
    },
    chat: {
      hint: 'Direct messages from your connected accounts',
      empty: 'No conversations yet', attachment: 'Attachment (view it in Instagram)', pick: 'Pick a conversation to read it',
      closed: 'Window closed', windowClosed: 'The 24-hour reply window has closed. You can still read this conversation.',
      placeholder: 'Write a message…', send: 'Send', sending: 'Sending…', back: 'All conversations',
      by: { rule: 'Sent by a rule', ai: 'Sent by AI', manual: 'Sent by you' },
      failed: 'Not delivered: {message}', toast: 'Message sent',
      filter: { label: 'Show', all: 'All', waiting: 'Unanswered', unread: 'Unread' },
      takeover: { badge: 'With you', off: 'The bot may answer here.', on: 'You are handling this chat. The bot returns at {time}.', start: 'Take over for 1 hour', resume: 'Hand back to the bot' },
    },
    starters: {
      hint: 'Up to 4 questions people can tap when they open an empty chat with you. Only shown in the Instagram app.', noAccount: 'Connect an Instagram account first.',
      others: 'Instagram already shows these questions, set outside Sosmio: {questions}. Saving here replaces them.', question: 'Question {n}', answer: 'Answer',
      add: 'Add a question', remove: 'Remove question', save: 'Save to Instagram', saved: 'Shown on Instagram', required: 'Fill in every question and answer',
    },
    missed: {
      title: 'Find older comments', hint: 'Looks at the newest 50 comments on one post for ones Sosmio never received. Nothing is sent until you confirm.', pick: 'Choose a post',
      look: 'Search', found: '{found} unanswered comment(s) found, {count} match an active rule.', start: 'Answer {count} comment(s)', started: '{count} answer(s) queued, done in about {minutes} minutes',
    },
    knowledge: {
      tab: { rules: 'Rules', starters: 'DM openers', facts: 'AI facts' }, add: 'Add a fact', edit: 'Edit fact', remove: 'Remove fact', saved: 'Saved',
      hint: 'Prices, shipping, opening hours, policies. Every AI rule reads these before it answers.', setup: 'AI settings',
      empty: 'Nothing here yet. Start with the question customers ask most.', only: 'Only for {account}', required: 'Fill in the topic and what the AI should know',
      topic: 'Topic or question', topicExample: 'Shipping cost', content: 'What the AI should know', private: 'Leave out secrets: the AI may repeat this to customers.', account: 'Used by',
      removeTitle: 'Remove this fact?', removeMessage: 'The AI will no longer know about "{name}".',
    },
    automation: {
      title: 'Automation', hint: 'Rules that reply to comments for you', create: 'New rule',
      order: 'Keyword rules are checked first. A same-text or AI rule answers whatever is left; the oldest one wins.',
      empty: { title: 'No rules yet', message: 'Add a rule to reply automatically when a comment contains a keyword, or let AI answer.' },
      type: { keyword: 'Keyword', text: 'Same text for everyone', ai: 'AI' }, anything: 'Any other message', mentioned: 'Mentions you in their story', reminds: 'Reminds after {time} if the link is unopened', limited: 'At most {count}× per person, {period}', byAi: 'AI answers: {prompt}', sendsDm: 'DM: {text}', hides: 'Hides the comment', onPost: 'Only on: {post}', followFirst: 'Asks for a follow before sending the link', opened: '{opened} of {sent} links opened', all: 'All accounts', active: 'Active', edit: 'Edit', remove: 'Delete',
      channel: { comment: 'Comments', chat: 'Direct messages', both: 'Comments and DMs', story: 'Story replies', mention: 'Story mentions' },
      form: {
        create: 'New Rule', edit: 'Edit Rule', name: 'Name', namePlaceholder: 'Price question', kind: 'Reply with', account: 'Account',
        channel: 'Reply to', channelHint: 'Direct messages can only be answered inside the 24-hour reply window. Anyone who sends STOP gets no more automatic DMs until they send START.',
        keywords: 'Keywords', keywordsHint: 'Separate with commas. The rule runs when a comment contains any of them.',
        reply: 'Reply', match: 'How to match', matches: { word: 'Whole word', contains: 'Anywhere in the text', exact: 'The whole text' }, matchHint: { word: '“cod” is found in “COD?”, not in “barcode”.', contains: '“cod” is also found in “barcode”.', exact: 'Only when the text is exactly the keyword.' }, exclude: 'Skip when it contains (optional)', excludeHint: 'Separate with commas. These words are checked first.',
        publicReply: 'Reply publicly', templateHint: '{name} becomes their username. {variation} picks one at random.',
        dm: 'Also send a DM to the commenter (optional)', dmHint: 'Instagram allows one DM per comment until the person answers.',
        post: 'Post', allPosts: 'All posts', postHint: 'Choose an account first. A rule for one post wins over rules for all posts.', postFailed: 'The posts could not be loaded. The rule can still cover all posts.',
        linkUrl: 'Link to send (optional)', linkTitle: 'Link button text', button: 'Ask for a tap first (optional button text)', linkText: 'Message with the link',
        buttonHint: 'With a tap button, the link is sent after the person taps it.', linkRequired: 'Fill in the link button and every message that goes with it',
        follow: 'Only send the link to followers', followText: 'Message for people who do not follow yet', followHint: 'It carries the same button, so they can tap again after following.',
        caption: 'Let AI read the post caption', delay: 'Wait before answering', now: 'Answer right away', seconds: '{n} seconds', minutes: '{n} min', hours: '{n} hours',
        hide: 'Hide the comment', limit: 'Answer the same person', limitCount: 'At most', period: { 0: 'Every time', 1: 'Per hour', 6: 'Per 6 hours', 24: 'Per day', 168: 'Per week', 720: 'Per 30 days' },
        ask: 'Ask before sending the link', askNothing: 'Nothing', askText: 'Question', askHint: 'Say what you will use it for. The answer is saved to the contact; after 3 unusable answers the link is sent anyway.', askRetry: 'If the answer is not usable (optional)',
        remind: 'If the link is not opened', remindNever: 'Do nothing', remindAfter: 'Remind after {time}', remindText: 'Reminder', remindHint: 'Sent once with the same link, only while the 24-hour reply window is open.',
        prompt: 'Instructions for AI', promptHint: 'Facts and tone the AI should use: opening hours, prices, policies.',
        required: 'Fill in the name, the keywords and at least one action', save: 'Save', cancel: 'Cancel',
      },
      alert: { title: 'Delete this rule?', message: '“{name}” stops replying right away.' },
      toast: { saved: 'Rule saved', removed: 'Rule deleted' },
    },
    auth: {
      login: { title: 'Welcome back', button: 'Log in', switch: 'New to Sosmio?', action: 'Create an account' },
      register: { title: 'Create a Sosmio account', button: 'Create account', switch: 'Already registered?', action: 'Log in' },
      subtitle: 'Sosmio replies to comments and direct messages on your Instagram business account, using rules you write.',
      name: 'Your name', email: 'Email address', password: 'Password', passwordHint: 'Use 8 characters or more',
      or: 'or', google: 'Continue with Google', logout: 'Sign out',
      confirm: 'We sent a confirmation link to your email. Open it, then log in here.',
      required: 'Please fill in every field', short: 'The password needs 8 characters or more',
      about: 'What is Sosmio?',
      linkExpired: 'That email link has expired or was already used. Log in, or ask for a new link.',
      reset: {
        forgot: 'Forgot your password?', needEmail: 'Type your email address first', sent: 'If that address has an account, a reset link is on its way. Check your inbox and spam folder.',
        title: 'Choose a new password', password: 'New password', save: 'Save password', saved: 'Password updated',
      },
      privacy: 'Privacy', terms: 'Terms',
      agree: 'By creating an account you agree to the Terms and the Privacy Policy.',
    },
  },
  id: {
    ...id,
    displayName: { label: 'Nama tampilan', save: 'Simpan nama', saved: 'Nama tampilan disimpan', invalid: 'Masukkan nama sepanjang 1–80 karakter.' },
    feature: {
      menu: {
        dashboard: 'Beranda', assistant: 'Asisten AI', report: 'Laporan', inbox: 'Pesan', comment: 'Komentar',
        conversation: 'DM', contact: 'Kontak', liveContent: 'Konten Live', automation: 'Automasi',
        schedule: 'Jadwal', template: 'Template Automasi', account: 'Integrasi Akun',
        operator: 'Akun Operator', contentTikTok: 'Konten TikTok', contentThreads: 'Konten Threads',
        storage: 'Storage', affiliate: 'Affiliate', setting: 'Pengaturan',
      },
      sidebar: { collapse: 'Ciutkan sidebar', expand: 'Lebarkan sidebar', theme: 'Mode gelap', language: 'Bahasa', more: 'Lainnya' },
      soon: 'Halaman ini belum dibuat.',
    },
    common: { cancel: 'Batal', confirm: 'Ya, lanjutkan', close: 'Tutup' },
    danger: {
      title: 'Hapus akun', hint: 'Menghapus akun Sosmio kamu beserta semua yang tersimpan: akun Instagram yang terhubung dan token aksesnya, komentar, pesan, aturan, pengaturan AI, dan riwayat. Tidak bisa dibatalkan.',
      button: 'Hapus akun', modal: 'Hapus akunmu?', label: 'Ketik {email} untuk konfirmasi', mismatch: 'Tidak cocok dengan email akunmu',
      confirm: 'Hapus permanen', cancel: 'Batal', toast: 'Akun dan datamu sudah dihapus',
    },
    account: {
      title: 'Integrasi Akun', hint: 'Akun media sosial yang komentarnya dibaca Sosmio', connect: 'Hubungkan Instagram',
      note: 'Hanya akun Instagram profesional (Bisnis atau Kreator) yang bisa dihubungkan.',
      empty: { title: 'Belum ada akun', message: 'Hubungkan akun Instagram supaya komentarnya mulai masuk ke sini.' },
      since: 'Terhubung {time}', remove: 'Putuskan',
      token: {
        ok: 'Akses berlaku sampai {date}', soon: 'Akses habis {date} ({days} hari lagi).',
        expired: 'Akses habis sejak {date}. Balasan tidak terkirim.',
        reconnect: 'Hubungkan ulang', keep: 'Tidak perlu diputuskan dulu; aturanmu tetap tersimpan.',
      },
      alert: { title: 'Putuskan akun ini?', message: 'Komentar dari @{name} berhenti masuk, komentar yang tersimpan dan postingan terjadwalnya ikut dihapus, dan aturan otomatis untuk akun ini ikut terhapus.' },
      toast: { connected: '@{name} terhubung', removed: 'Akun diputuskan' },
      webhook: {
        ok: 'Webhook aktif ({fields})', repaired: 'Webhook dipasang ulang ({fields})', missing: 'Webhook belum berlangganan',
        failed: 'Pemeriksaan webhook gagal: {message}', check: 'Periksa lagi',
        creator: 'Tipe akun {type}: pesan Instagram hanya untuk akun Bisnis',
      },
    },
    comment: {
      hint: 'Komentar dari akun yang terhubung',
      filter: { all: 'Semua', pending: 'Belum dibalas', resolved: 'Sudah dibalas', ignored: 'Diabaikan' },
      empty: 'Tidak ada komentar', reply: 'Balas', placeholder: 'Tulis balasan…', send: 'Kirim', ignore: 'Abaikan', reopen: 'Buka lagi',
      by: { rule: 'Dibalas oleh aturan', ai: 'Dibalas oleh AI', manual: 'Dibalas olehmu' },
      failed: 'Automasi gagal: {message}', dm: 'DM terkirim: {text}', hidden: 'Disembunyikan di Instagram', toast: 'Balasan terkirim',
    },
    schedule: {
      title: 'Jadwal', hint: 'Siapkan postingan, Sosmio yang menerbitkan tepat waktu', create: 'Postingan baru', edit: 'Ubah postingan', remove: 'Hapus', view: 'Lihat di Instagram', noCaption: 'Tanpa caption',
      permission: 'Menerbitkan postingan butuh satu izin tambahan dari Instagram. Balasan dan aturanmu tetap jalan.', allow: 'Izinkan posting',
      tab: { upcoming: 'Akan datang', published: 'Sudah terbit' }, kind: { post: 'Postingan atau reel', story: 'Story' },
      status: { draft: 'Draf', scheduled: 'Terjadwal', preparing: 'Disiapkan', ready: 'Siap terbit', publishing: 'Diterbitkan', published: 'Terbit', failed: 'Gagal' },
      empty: { upcoming: 'Belum ada postingan terjadwal', published: 'Belum ada yang terbit dari Sosmio' },
      alert: { title: 'Hapus postingan ini?', message: 'Postingan ini tidak akan diterbitkan.', published: 'Hanya dihapus dari daftar ini. Postingannya tetap ada di platformnya.' },
      toast: { saved: 'Postingan dijadwalkan', many: 'Dijadwalkan ke {count} akun', draft: 'Draf disimpan' },
      form: {
        kind: 'Jenis', account: 'Akun', accounts: 'Terbitkan ke', each: 'Tiap akun mendapat postingannya sendiri, yang bisa diubah atau dihapus terpisah.', files: 'Gambar dan video', addFile: 'Tambah file', removeFile: 'Hapus file', earlier: 'Geser kiri', later: 'Geser kanan',
        filesHint: { post: 'Satu gambar, satu video (menjadi reel), atau 2 sampai 10 file untuk carousel. Video maksimal 300 MB.', story: 'Satu gambar atau video. Paling pas 9:16 tegak. Video maksimal 100 MB dan 60 detik.' },
        shape: 'Ada gambar yang terlalu tinggi atau terlalu lebar. Instagram bisa menolaknya; yang aman 4:5, 1:1, dan 1,91:1.',
        caption: 'Caption', count: '{length}/2200 karakter · {hashtags}/30 hashtag', firstComment: 'Komentar pertama (opsional)',
        rule: 'Balasan otomatis untuk postingan ini (opsional)', noRule: 'Tidak ada', ruleHint: 'Salinan aturan ini langsung aktif di postingan baru begitu terbit.',
        time: 'Terbit pada (waktu perangkatmu)', draft: 'Simpan draf', save: 'Jadwalkan', draftOnly: '{accounts} belum mengizinkan posting. Hapus centangnya, atau simpan sebagai draf.',
        needAccount: 'Pilih minimal satu akun', needTime: 'Pilih tanggal dan jam', needFile: 'Tambahkan gambar atau video', past: 'Pilih waktu yang belum lewat',
        oneFile: 'Story hanya berisi satu file', storySize: 'Video story maksimal 100 MB', tenFiles: 'Postingan maksimal berisi 10 file', hashtags: 'Hashtag maksimal 30',
        bad: { video: 'Pakai video MP4 atau MOV', size: 'Videonya lebih dari 300 MB', image: 'Gambar ini tidak bisa dibaca. Coba JPEG atau PNG.' },
      },
    },
    youtube: {
      connect: 'Hubungkan YouTube', hint: 'YouTube: tepat satu video. Baris pertama jadi judul (100 karakter), seluruh caption jadi deskripsi. Diunggah privat, lalu dijadikan publik tepat waktu.',
      noStory: 'YouTube tidak punya story', oneVideo: 'YouTube butuh tepat satu video', needTitle: 'YouTube butuh caption; baris pertamanya jadi judul',
      longTitle: 'Baris pertama adalah judul YouTube, maksimal 100 karakter', brackets: 'YouTube tidak menerima tanda < atau > di teks',
    },
    facebook: {
      connect: 'Hubungkan Facebook Page', hint: 'Facebook: teks, maksimal 10 gambar, atau satu video (3 sampai 90 detik, menjadi reel). Belum bisa story.',
      noStory: 'Story Facebook belum didukung', mixed: 'Postingan Facebook berisi gambar atau satu video, tidak bisa campur',
    },
    threads: {
      connect: 'Hubungkan Threads', checked: 'Balasan baru dicek tiap beberapa menit', demo: 'Threads butuh akun yang sudah masuk', view: 'Lihat postingan',
      hint: 'Threads: maksimal 500 karakter, file opsional, tanpa story.', noStory: 'Threads tidak punya story', tooLong: 'Postingan Threads maksimal 500 karakter', empty: 'Tulis sesuatu atau tambahkan file',
    },
    report: {
      title: 'Laporan', hint: 'Semua tindakan yang dilakukan aturanmu', empty: 'Belum ada tindakan otomatis', rule: 'Aturan: {name}',
      filter: { all: 'Semua', success: 'Terkirim', failed: 'Gagal' }, action: { reply: 'Balasan komentar', dm: 'Pesan langsung', hide: 'Komentar disembunyikan' },
      channel: { comment: 'dari komentar', chat: 'dari DM', story: 'dari balasan story', mention: 'Mention story' },
    },
    platformError: {
      fetch: 'Meta gagal mengambil filenya. Coba jadwalkan ulang.',
      expired: 'Unggahannya kedaluwarsa sebelum terbit. Jadwalkan ulang.',
      busy: 'Platformnya sedang bermasalah. Coba lagi beberapa menit lagi.',
      upload: 'Videonya gagal diproses. Ekspor ulang sebagai MP4 atau perkecil ukurannya.',
      video: 'Format video ini tidak didukung. Pakai MP4 atau MOV.',
      imageSize: 'Gambarnya lebih dari 8 MB. Pakai yang lebih kecil.',
      imageFormat: 'Format gambar ini tidak didukung. Pakai JPG.',
      ratio: 'Gambarnya terlalu tinggi atau terlalu lebar. Pakai rasio antara 4:5 dan 1.91:1.',
      caption: 'Caption-nya terlalu panjang. Maksimal 2.200 karakter, 30 hashtag, dan 20 @mention.',
      carousel: 'Carousel butuh 2 sampai 10 foto atau video.',
      mentions: 'Terlalu banyak @mention. Maksimal 20.',
      daily: 'Akun ini sudah mencapai batas posting harian Instagram. Coba lagi besok.',
      restricted: 'Instagram membatasi akun ini. Buka aplikasi Instagram dan selesaikan yang diminta.',
      blocked: 'Instagram menahannya karena dikira spam. Cek profilmu dulu sebelum mencoba lagi.',
      window: 'Sudah lewat 24 jam sejak pesan terakhirnya, jadi Instagram tidak mengizinkan balasan.',
      unreachable: 'Orang ini sedang tidak bisa menerima pesan.',
      reconnect: 'Koneksinya habis. Hubungkan ulang akun ini di Integrasi Akun.',
      unsure: 'Hasilnya tidak terkonfirmasi. Cek profilmu dulu sebelum mencoba lagi.',
      file: 'Filenya sudah tidak ada. Unggah ulang.',
      late: 'Prosesnya terlalu lama dan jadwalnya terlewat. Jadwalkan ulang.',
    },
    contact: {
      title: 'Kontak', hint: 'Orang yang berkomentar atau mengirim pesan ke akunmu', empty: 'Belum ada kontak',
      search: 'Nama, tag, email, atau catatan', find: 'Cari', comments: '{count} komentar', chat: 'Buka DM',
      open: 'Kontak', export: 'Ekspor CSV', stage: 'Tahap', tags: 'Tag, pisahkan dengan koma', email: 'Email', phone: 'Nomor HP', note: 'Catatan', saved: 'Kontak tersimpan', dmStopped: 'Minta tidak dikirimi DM otomatis',
      stages: { all: 'Semua', due: 'Waktunya dihubungi', new: 'Baru', talking: 'Lagi ngobrol', interested: 'Tertarik', won: 'Pelanggan', lost: 'Tidak jadi' },
      followUp: 'Ingatkan aku menghubungi lagi', followUpNote: 'Soal apa?', followUpHint: 'Muncul di Beranda saat waktunya. Tidak ada pesan yang terkirim sendiri.', followUpDone: 'Sudah, hapus pengingat', followUpAt: 'Hubungi {time}',
    },
    queue: {
      title: '{count} pesan menunggu kamu', done: 'Semua sudah terjawab', answered: '{count} balasan otomatis terkirim dalam 24 jam terakhir',
      empty: 'Antrean kosong. Bot tetap menjawab, dan yang tidak bisa ditanganinya muncul di sini.', filter: 'Tampilkan akun',
      comment: 'Komentar di @{account}', chat: 'DM ke @{account}', finish: 'Selesai', failed: 'Antrean gagal dimuat.', followUps: '{count} kontak waktunya dihubungi lagi', next: 'Berikutnya terbit: {time}, {count} akun',
    },
    dashboard: {
      card: {
        today: 'Komentar hari ini', todayHint: 'Komentar masuk sejak tengah malam',
        week: 'Komentar 7 hari', weekHint: 'Tujuh hari terakhir, termasuk hari ini',
        pending: 'Menunggu balasan', pendingHint: 'Buka kotak masuk komentar untuk membalas',
        auto: 'Terbalas otomatis', autoHint: '{auto} dari {replied} balasan berasal dari aturan atau AI',
        tokens: 'Token AI minggu ini', tokensHint: '{total} token terpakai sepanjang waktu',
        accounts: 'Akun terhubung', accountsHint: 'Akun Instagram sumber komentar',
      },
      empty: { title: 'Belum ada akun terhubung', message: 'Hubungkan akun Instagram supaya komentar mulai masuk.' },
      retry: 'Coba lagi',
    },
    chat: {
      hint: 'Pesan langsung dari akun yang terhubung',
      empty: 'Belum ada percakapan', attachment: 'Lampiran (lihat di Instagram)', pick: 'Pilih percakapan untuk membacanya',
      closed: 'Jendela tutup', windowClosed: 'Jendela balas 24 jam sudah tutup. Percakapan tetap bisa dibaca.',
      placeholder: 'Tulis pesan…', send: 'Kirim', sending: 'Mengirim…', back: 'Semua percakapan',
      by: { rule: 'Dikirim oleh aturan', ai: 'Dikirim oleh AI', manual: 'Dikirim olehmu' },
      failed: 'Gagal terkirim: {message}', toast: 'Pesan terkirim',
      filter: { label: 'Tampilkan', all: 'Semua', waiting: 'Belum dijawab', unread: 'Belum dibaca' },
      takeover: { badge: 'Kamu tangani', off: 'Bot boleh menjawab di sini.', on: 'Kamu yang tangani. Bot kembali pukul {time}.', start: 'Ambil alih 1 jam', resume: 'Kembalikan ke bot' },
    },
    starters: {
      hint: 'Maksimal 4 pertanyaan yang bisa diketuk orang saat membuka chat kosong denganmu. Hanya tampil di aplikasi Instagram.', noAccount: 'Hubungkan akun Instagram dulu.',
      others: 'Instagram sudah menampilkan pertanyaan yang dibuat di luar Sosmio: {questions}. Kalau kamu simpan di sini, semuanya terganti.', question: 'Pertanyaan {n}', answer: 'Jawaban',
      add: 'Tambah pertanyaan', remove: 'Hapus pertanyaan', save: 'Simpan ke Instagram', saved: 'Sudah tampil di Instagram', required: 'Isi semua pertanyaan dan jawabannya',
    },
    missed: {
      title: 'Cari komentar lama', hint: 'Memeriksa 50 komentar terbaru di satu postingan, mencari yang tidak pernah masuk ke Sosmio. Belum ada yang dikirim sebelum kamu setuju.', pick: 'Pilih postingan',
      look: 'Cari', found: '{found} komentar belum dijawab, {count} cocok dengan aturan aktif.', start: 'Balas {count} komentar', started: '{count} balasan mengantre, selesai sekitar {minutes} menit',
    },
    knowledge: {
      tab: { rules: 'Aturan', starters: 'Pembuka DM', facts: 'Bekal AI' }, add: 'Tambah bekal', edit: 'Ubah bekal', remove: 'Hapus bekal', saved: 'Tersimpan',
      hint: 'Harga, ongkir, jam buka, kebijakan. Semua aturan AI membaca ini sebelum menjawab.', setup: 'Pengaturan AI',
      empty: 'Masih kosong. Mulai dari pertanyaan yang paling sering masuk.', only: 'Khusus {account}', required: 'Isi topik dan hal yang perlu diketahui AI',
      topic: 'Topik atau pertanyaan', topicExample: 'Ongkir', content: 'Yang perlu diketahui AI', private: 'Jangan tulis rahasia: AI bisa menyampaikannya ke pelanggan.', account: 'Dipakai oleh',
      removeTitle: 'Hapus bekal ini?', removeMessage: 'AI tidak akan tahu lagi soal "{name}".',
    },
    automation: {
      title: 'Automasi', hint: 'Aturan yang membalas komentar untukmu', create: 'Aturan baru',
      order: 'Aturan kata kunci dicek lebih dulu. Aturan teks sama atau AI menjawab sisanya; yang paling lama dibuat yang dipakai.',
      empty: { title: 'Belum ada aturan', message: 'Tambahkan aturan untuk membalas otomatis saat komentar memuat kata kunci, atau biarkan AI yang menjawab.' },
      type: { keyword: 'Kata kunci', text: 'Teks sama untuk semua', ai: 'AI' }, anything: 'Pesan apa pun yang lain', mentioned: 'Menyebut kamu di story mereka', reminds: 'Mengingatkan setelah {time} bila link belum dibuka', limited: 'Maksimal {count}× per orang, {period}', byAi: 'Dijawab AI: {prompt}', sendsDm: 'DM: {text}', hides: 'Menyembunyikan komentar', onPost: 'Hanya di: {post}', followFirst: 'Minta follow sebelum link dikirim', opened: '{opened} dari {sent} link dibuka', all: 'Semua akun', active: 'Aktif', edit: 'Ubah', remove: 'Hapus',
      channel: { comment: 'Komentar', chat: 'Pesan langsung', both: 'Komentar dan DM', story: 'Balasan story', mention: 'Mention di story' },
      form: {
        create: 'Aturan Baru', edit: 'Ubah Aturan', name: 'Nama', namePlaceholder: 'Tanya harga', kind: 'Balas dengan', account: 'Akun',
        channel: 'Balas di', channelHint: 'Pesan langsung hanya bisa dibalas dalam jendela 24 jam. Yang mengirim STOP atau BERHENTI tidak dikirimi DM otomatis lagi sampai ia mengirim MULAI.',
        keywords: 'Kata kunci', keywordsHint: 'Pisahkan dengan koma. Aturan jalan saat komentar memuat salah satunya.',
        reply: 'Balasan', match: 'Cara mencocokkan', matches: { word: 'Kata utuh', contains: 'Di mana saja dalam teks', exact: 'Seluruh teks' }, matchHint: { word: '“harga” cocok dengan “harganya?”, tapi tidak dengan “berharga”.', contains: '“harga” juga cocok dengan “berharga”.', exact: 'Hanya jika teksnya persis sama dengan kata kunci.' }, exclude: 'Lewati jika berisi (opsional)', excludeHint: 'Pisahkan dengan koma. Kata ini dicek paling dulu.',
        publicReply: 'Balas di kolom komentar', templateHint: '{name} menjadi username orangnya. {variation} dipilih acak salah satu.',
        dm: 'Kirim juga DM ke pengomentar (opsional)', dmHint: 'Instagram mengizinkan satu DM per komentar sampai orangnya membalas.',
        post: 'Postingan', allPosts: 'Semua postingan', postHint: 'Pilih akun dulu. Aturan untuk satu postingan menang atas aturan untuk semua postingan.', postFailed: 'Postingan gagal dimuat. Aturan tetap bisa dipakai untuk semua postingan.',
        linkUrl: 'Link yang dikirim (opsional)', linkTitle: 'Teks tombol link', button: 'Minta ketuk tombol dulu (teks tombol, opsional)', linkText: 'Pesan berisi link',
        buttonHint: 'Kalau tombol ini diisi, link baru dikirim setelah orangnya mengetuk.', linkRequired: 'Isi teks tombol link dan semua pesan berisi link atau ajakan follow',
        follow: 'Kirim link hanya ke follower', followText: 'Pesan untuk yang belum follow', followHint: 'Tombolnya ikut dikirim lagi, jadi mereka bisa mengetuk ulang setelah follow.',
        caption: 'Izinkan AI membaca caption postingan', delay: 'Tunggu sebelum membalas', now: 'Langsung balas', seconds: '{n} detik', minutes: '{n} menit', hours: '{n} jam',
        hide: 'Sembunyikan komentar', limit: 'Balas orang yang sama', limitCount: 'Maksimal', period: { 0: 'Setiap kali', 1: 'Per jam', 6: 'Per 6 jam', 24: 'Per hari', 168: 'Per minggu', 720: 'Per 30 hari' },
        ask: 'Minta dulu sebelum kirim link', askNothing: 'Tidak minta apa-apa', askText: 'Pertanyaan', askHint: 'Sebutkan dipakai untuk apa. Jawabannya tersimpan di kontak; setelah 3 jawaban yang tidak pas, link tetap dikirim.', askRetry: 'Bila jawabannya tidak pas (opsional)',
        remind: 'Bila link belum dibuka', remindNever: 'Biarkan saja', remindAfter: 'Ingatkan setelah {time}', remindText: 'Pesan pengingat', remindHint: 'Terkirim sekali dengan link yang sama, selama jendela balas 24 jam masih terbuka.',
        prompt: 'Instruksi untuk AI', promptHint: 'Fakta dan gaya yang dipakai AI: jam buka, harga, kebijakan.',
        required: 'Isi nama, kata kunci, dan minimal satu tindakan', save: 'Simpan', cancel: 'Batal',
      },
      alert: { title: 'Hapus aturan ini?', message: '“{name}” langsung berhenti membalas.' },
      toast: { saved: 'Aturan tersimpan', removed: 'Aturan dihapus' },
    },
    auth: {
      login: { title: 'Selamat datang kembali', button: 'Masuk', switch: 'Baru di Sosmio?', action: 'Buat akun' },
      register: { title: 'Buat akun Sosmio', button: 'Buat akun', switch: 'Sudah terdaftar?', action: 'Masuk' },
      subtitle: 'Sosmio membalas komentar dan pesan langsung di akun Instagram bisnismu, memakai aturan yang kamu tulis sendiri.',
      name: 'Nama kamu', email: 'Alamat email', password: 'Kata sandi', passwordHint: 'Pakai 8 karakter atau lebih',
      or: 'atau', google: 'Lanjutkan dengan Google', logout: 'Keluar',
      confirm: 'Kami mengirim link konfirmasi ke emailmu. Buka link itu, lalu masuk di sini.',
      required: 'Mohon isi semua kolom', short: 'Kata sandi butuh 8 karakter atau lebih',
      about: 'Apa itu Sosmio?',
      linkExpired: 'Link email itu sudah kedaluwarsa atau pernah dipakai. Masuk, atau minta link baru.',
      reset: {
        forgot: 'Lupa kata sandi?', needEmail: 'Isi alamat emailmu dulu', sent: 'Kalau email itu terdaftar, link reset sedang dikirim. Cek kotak masuk dan folder spam.',
        title: 'Buat kata sandi baru', password: 'Kata sandi baru', save: 'Simpan kata sandi', saved: 'Kata sandi diperbarui',
      },
      privacy: 'Privasi', terms: 'Ketentuan',
      agree: 'Dengan membuat akun, kamu menyetujui Ketentuan Layanan dan Kebijakan Privasi.',
    },
  },
}

function stored(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

// A link can ask for a language (/privacy?lang=en), so a reviewer needs no switch.
const asked = new URLSearchParams(globalThis.location?.search).get('lang')
export const locale = ref(['id', 'en'].includes(asked) ? asked : stored('locale', 'id'))
if (globalThis.document?.documentElement) document.documentElement.lang = locale.value

export function setLocale(value) {
  locale.value = value
  document.documentElement.lang = value
  try {
    localStorage.setItem('locale', value)
  } catch {}
}

function lookup(path) {
  const found = path.split('.').reduce((node, part) => node?.[part], messages[locale.value])
  return typeof found == 'string' ? found : null
}

// `count` picks a plural form from "one | many" messages.
export function t(path, params = {}, count) {
  let found = lookup(path)
  if (found == null) return path
  if (found.includes(' | ')) {
    const forms = found.split(' | ')
    found = count == 1 ? forms[0] : forms[forms.length - 1]
  }
  return found.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '')
}

// Splits a message around one placeholder so a component can render in its place.
export function tSplit(path, name) {
  const [before, after = ''] = (lookup(path) ?? path).split(`{${name}}`)
  return { before, after }
}

export function formatNumber(value) {
  return new Intl.NumberFormat(locale.value == 'id' ? 'id-ID' : 'en-US').format(value || 0)
}

export function formatRelative(date) {
  const diff = (new Date(date).getTime() - Date.now()) / 1000
  const formatter = new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto', style: 'short' })
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds) return formatter.format(Math.round(diff / seconds), unit)
  }
  return formatter.format(Math.round(diff), 'second')
}

const pad = (n) => String(n).padStart(2, '0')

export function formatDate(date) {
  const d = new Date(date)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDay(date) {
  return new Intl.DateTimeFormat(locale.value == 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date))
}

export function formatTime(date) {
  const d = new Date(date)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatRupiah(value) {
  return `Rp${new Intl.NumberFormat('id-ID').format(value || 0)}`
}

export function capitalize(value) {
  return String(value || '').replace(/^./, (c) => c.toUpperCase())
}

export function te(path) {
  return lookup(path) != null
}

export function formatDayLong(date) {
  return new Intl.DateTimeFormat(locale.value == 'id' ? 'id-ID' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date))
}

export function toLocal(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
