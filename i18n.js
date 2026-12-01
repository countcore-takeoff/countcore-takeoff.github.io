// Interface text in English and Arabic. The Arabic is a first draft for a native reader to check.
(function () {
  const S = {
    en: {
      skip: 'Skip to content',
      nav_jobs: 'Jobs', nav_check: 'To check', nav_records: 'Records',
      nav_about: 'About', nav_terms: 'Terms and rules', nav_profile: 'Your details', nav_main: 'Main',
      sign_in: 'Sign in', sign_out: 'Sign out',
      lang_switch: 'العربية', lang_switch_label: 'Show the site in Arabic',
      theme_dark: 'Dark', theme_light: 'Light',
      theme_to_dark: 'Switch to dark mode', theme_to_light: 'Switch to light mode',
      demo_banner: 'Demo mode. Nothing you send here is uploaded, and the jobs shown are examples.',
      demo_reset: 'Reset the demo jobs', demo_was_reset: 'Demo jobs reset',
      foot_for: 'For {company} staff with a company account.',

      // home page
      h_title: 'Counts and BOQs from ELV drawings',
      h_lede: 'Send a project\'s drawings through this site. Every device on the sheets is counted, circled and numbered, and the BOQ, the marked-up drawings and the takeoff notes come back to you as V1.',
      open_demo: 'Open the demo',
      demo_note: 'Google sign-in is not connected yet, so the site runs as a demo. Nothing is uploaded.',
      only_domain: 'Only {d} accounts can sign in.',
      h_go_jobs: 'Go to your jobs',
      h_sheet: 'Example sheet', h_counted: 'Counted: {n}',
      h_plan_label: 'Example floor plan. Data outlets, wireless access points and cameras are circled and numbered in red.',
      h_sched: 'Counted on this sheet', h_item: 'Item', h_qty: 'Qty',
      h_sym_data: 'Data outlet', h_sym_ap: 'Wireless access point', h_sym_cam: 'CCTV camera',
      h_plan_note: 'Each counted symbol is circled and numbered on the drawing, so every BOQ line can be traced back to the sheet.',
      h_out_title: 'What comes back', h_out_file: 'File', h_out_format: 'Format', h_out_what: 'What is in it',
      h_outs: [
        ['BOQ', 'Excel', 'Quantities for each system in the company take-off sheet layout.'],
        ['Completed drawings', 'PDF', 'Every counted device circled and numbered, sheet by sheet.'],
        ['Takeoff notes', 'PDF', 'The sheets used, the calls made where the drawings were unclear, and anything still open.']
      ],
      h_out_after: 'If something is wrong, report it on the job page and the fix comes back as V2.',
      h_how_title: 'How a job runs',
      h_steps: [
        ['Send', 'Drop the zip or PDFs, tick the scope and add any client specs, such as the average cable run or camera recording days.'],
        ['Count', 'The drawings are counted. If a sheet leaves something open, such as a symbol missing from the legend, the question comes to the job page for your team.'],
        ['Check', 'A reviewer checks V1 before the team sees it.'],
        ['Download', 'The team downloads V1. Issues raised on the job page come back fixed in the next version.'],
        ['Confirm', 'Once the output is right, confirm receipt. The drawings and every job file are deleted {days} later. If nobody confirms, they are deleted {days30} after the latest version is released. The project name and the takeoff summary stay on record.']
      ],
      h_sys_title: 'Systems covered', h_sys_note: 'Tick one or more when you send a job.',
      h_next_title: 'Next: solutions', h_next_tag: 'Planned',
      h_next_body: 'Counting is the first part. The plan is to build a first-pass solution from the same counts: UTP and fibre cabling, patch panels, switch ports and camera recording storage, sized from the client specs on the job and the company product list.',
      h_next_body2: 'That is why the send form already asks for the cable run, cable box length, patch panel size and recording time.',
      h_files_title: 'Your files',
      h_files_body: 'Uploads are stored in the company\'s Google Workspace. A job can be opened only by the person who sent it, the team members they add and the reviewers. The drawings and every file for the job are deleted {days} after receipt is confirmed. If nobody confirms, they are deleted {days30} after the latest version is released.',
      h_terms_link: 'Read the terms and rules',

      for_company: 'for',
      gsi_unreadable: 'Google sign-in returned something unreadable. Try again.',
      not_company: '{email} is not a company account. Sign in with your {d} account.',
      gsi_failed: 'Google sign-in could not load. Check the connection and reload the page.',

      // details after sign-in
      w_title: 'Your details',
      w_intro: 'Before your first job, fill in your details and read the rules. Reviewers and the team on your jobs see these details.',
      w_intro_again: 'The terms and rules have changed since you accepted them. Read them and confirm to carry on.',
      w_edit_intro: 'Reviewers and the team on your jobs see these details.',
      pf_name: 'Full name', pf_email: 'Email', pf_from_google: 'From your Google account',
      pf_title: 'Job title', pf_dept: 'Department', pf_dept_pick: 'Choose a department',
      pf_mobile: 'Mobile number', pf_mobile_hint: 'Optional. Used only to reach you about your jobs.',
      pf_office: 'Office or city', pf_office_hint: 'Optional.',
      pf_rules_title: 'The main rules',
      rules: [
        'Check the output against the drawings before pricing it or sending it to a client.',
        'Send only company project files that you are allowed to share inside the company.',
        'Answer questions and report issues on the job page, so they stay on record.',
        'The drawings and job files are deleted {days} after you confirm receipt, or {days30} after the latest version is released if nobody confirms. Download what you need first.',
        'Use your own account and do not share it.'
      ],
      pf_accept: 'I have read and accept the {terms}.', pf_terms_link: 'terms and rules',
      pf_save_first: 'Save and continue', pf_save: 'Save changes', pf_saved: 'Details saved',
      pf_accepted_on: 'You accepted the terms and rules on {date}.',
      pf_missing: 'Fill in {list}.',
      pf_must_accept: 'Tick the box to accept the terms and rules.',
      pf_mobile_bad: 'The mobile number can have digits, spaces and a + at the start.',

      // terms page
      terms_title: 'Terms and rules',
      terms_updated: 'Last updated {date}',
      terms_intro: 'These terms apply to everyone who signs in to {app}. You accept them when you confirm your details at first sign-in, and again whenever they change.',
      terms: [
        { h: 'Who can use the site', items: [
          'The site is for {company} staff with a {d} Google account.',
          'Sign in with your own account. Do not share it or let someone else work in your session.',
          'Access ends when you leave the company, and can be removed at any time if these rules are broken.'
        ] },
        { h: 'What you may send', items: [
          'Drawings, specifications and client BOQs for company projects that need a takeoff.',
          'Accepted formats: ZIP, PDF, DWG, DXF, XLS and XLSX.',
          'Do not send personal files, files unrelated to a project, or programs, scripts and macro-enabled files.',
          'If a client agreement limits who may see the drawings, check before sending, and say in the notes if the drawings must not be kept for testing.',
          'When drawings are revised, send the new set as a new job and give the earlier job number in the notes.'
        ] },
        { h: 'The output', items: [
          'The BOQ, the completed drawings and the takeoff notes are a working draft for the person preparing the quotation.',
          'Counts follow the drawings as they were sent. Read the takeoff notes for the calls made where the drawings were unclear.',
          'Check the output against the drawings before pricing it or sending it to a client. {company} stays responsible for every quotation and submittal.',
          'The output is for company work. Share it outside the company only as part of a quotation or submittal for that project.',
          'The needed-by date sets the order of the queue and is a target date only.'
        ] },
        { h: 'Questions, issues and versions', items: [
          'Answer questions on the job page so the answers stay with the job.',
          'Report issues on the job page. Fixes come back as the next version (V2, V3 and so on), and earlier versions stay listed until the files are deleted.',
          'A reviewer checks each version before the team sees it.'
        ] },
        { h: 'Files and deletion', items: [
          'Uploads and output are stored in the company\'s Google Workspace and on the computer that runs the counts.',
          'A job can be opened only by the person who sent it, the team members they add and the reviewers.',
          'When you confirm receipt, the drawings and every file for the job are deleted from both places {days} later.',
          'If nobody confirms receipt, the drawings and every file for the job are deleted {days30} after the latest version was released. Reporting an issue pauses this until the next version is released. The job page shows the date, and the sender and the team get an email 7 days and 1 day before.',
          'After deletion the record keeps the job number, the project name, who sent it, the dates and the takeoff summary.',
          'A reviewer can mark a job to keep its drawings for testing the counting. The job page shows when this is done, and kept drawings are used only inside the company for that purpose.'
        ] },
        { h: 'Your details and privacy', items: [
          'Google gives the site your name and email. At first sign-in you add your job title and department, and if you choose, a mobile number and office.',
          'These details show who sent a job and are used to email you updates about your jobs. Reviewers and the team on your jobs can see them.',
          'Each job keeps an activity log of who did what and when.',
          'The site sets no tracking or advertising cookies. Your browser stores your language and theme choice, and your sign-in until you close the tab.',
          'You can change your details at any time under Your details.'
        ] },
        { h: 'Misuse', items: [
          'Sharing your account, sending files you have no right to share, or trying to open other people\'s jobs can lead to your access being removed, and is handled under company policy.'
        ] },
        { h: 'Changes to these terms', items: [
          'When these terms change, the date above changes and you are asked to accept them again at your next sign-in.'
        ] }
      ],

      loading_jobs: 'Loading your jobs', loading_job: 'Loading the job', loading: 'Loading',
      send_title: 'Send drawings for takeoff',
      your_jobs: 'Your jobs',
      no_jobs: 'No jobs yet. Drop drawings above to send your first one.',
      col_job: 'Job', col_project: 'Project', col_sent_by: 'Sent by', col_sent: 'Sent', col_due: 'Due', col_status: 'Status',
      col_confirmed: 'Confirmed', col_deleted: 'Files deleted', col_summary: 'Summary',
      you: 'You',
      drop_main: 'Drop the zip, PDFs or DWGs here',
      drop_sub: 'or {pick}. A client BOQ in Excel can go in too.',
      drop_pick: 'choose files',
      remove: 'Remove', remove_file: 'Remove {name}',
      f_project: 'Project name', f_client: 'Client or consultant', f_due: 'Needed by', optional: 'Optional',
      f_scope: 'Scope', f_team: 'Team on this job',
      f_team_hint: 'They can see the job, answer questions and confirm it. Separate addresses with commas.',
      specs_summary: 'Client specs, if the client gave any',
      specs_hint: 'Leave a box empty to use the company default shown in grey.',
      as_drawn: 'as drawn',
      f_notes: 'Notes for the takeoff',
      f_notes_hint: 'For example: ground and first floor only, or use the client BOQ format.',
      send_btn: 'Send for takeoff',
      before_sending: 'Before sending:',
      p_files: 'Add the drawings first.',
      p_project: 'Give the project a name.',
      p_scope: 'Tick at least one item under Scope.',
      p_team: 'Team members need {d} addresses: {list}.',
      uploading: 'Uploading {a} of {b}',
      sent_ok: 'Sent. {link} is in the queue. You will get an email when V1 is ready.',
      sent_say: 'Sent for takeoff',

      st_received: 'Received', st_counting: 'Counting', st_questions: 'Questions for you', st_checking: 'Being checked',
      st_ready: 'V{n} ready', st_ready_by: 'V{n} ready, confirm by {date}', st_confirmed: 'Confirmed, files go {date}',
      tr_received: 'Received', tr_counting: 'Counting', tr_checking: 'Checking', tr_ready: 'Ready', tr_confirmed: 'Confirmed', tr_deleted: 'Files deleted',
      tr_flag: 'waiting on your answers', tr_label: 'Progress',

      all_jobs: 'All jobs',
      tb_label: 'Job details', tb_no: 'Job no.', tb_client: 'Client or consultant', tb_sent_by: 'Sent by', tb_sent: 'Sent',
      tb_due: 'Needed by', tb_scope: 'Scope', tb_team: 'Team', tb_specs: 'Client specs', tb_notes: 'Notes',
      tb_files: 'Drawings received', tb_status: 'Status', none: 'None', company_defaults: 'Company defaults',

      versions: 'Versions', v_col: 'Version', v_issued: 'Issued', v_files: 'Files', v_note: 'Note',
      v_checking: 'V1 is being checked. You will get an email when it is released.',
      v_none: 'Nothing issued yet. V1 appears here with the BOQ, the completed drawings and the takeoff notes.',

      q_title: 'Questions from the takeoff', q_done: 'Questions answered',
      q_hint: 'The count carries on once these are answered. Anyone on the team can answer.',
      q_answered: 'Answered:', q_answer: 'Answer', q_send: 'Send answers',
      q_empty: 'Write at least one answer before sending.', q_say: 'Answers sent',

      r_title: 'Confirm receipt',
      r_body: 'When you have downloaded V{n} and it looks right, confirm it here. {days} later the drawings and every file for this job are deleted for good. Only the project name and the takeoff summary are kept.',
      r_btn: 'Received, all good',
      r_confirm: 'Confirm that V{n} is received and correct?\n\nAll files for this job, drawings included, will be deleted for good in {days}. Download what you need first.',
      r_say: 'Confirmed',
      r_clock: 'If nobody confirms, the drawings and every file for this job are deleted on {date}, {days} after V{n} was released ({left} left). Reporting an issue stops the clock until the next version.',
      d_title: 'Confirmed',
      d_body: 'Confirmed on {a}. The files are deleted on {b}, {when}. Download anything you still need before then.',
      d_tomorrow: 'tomorrow', d_in: 'in {days}',
      d_keep: 'A reviewer marked this job to keep for testing, so its drawings stay after that date.',

      i_title: 'Report an issue', i_what: 'What is wrong or missing?',
      i_hint: 'Name the sheet and the item where you can. The fix comes back as the next version.',
      i_attach: 'Attach a marked-up drawing or the client comments',
      i_send: 'Send issue', i_empty: 'Describe the issue before sending.', i_say: 'Issue sent',
      i_list: 'Issues raised',

      rv_title: 'Reviewer',
      rv_wait: 'V{n} is waiting for your check. The team sees it once you release it.',
      rv_release: 'Release V{n} to the team', rv_change: 'What needs changing', rv_back: 'Send back',
      rv_back_empty: 'Say what needs changing before sending it back.',
      rv_keep: 'Keep the drawings for testing the counter after the job is deleted',
      rv_released: 'Released', rv_sent_back: 'Sent back',

      activity: 'Activity',
      a_sent: 'Sent for takeoff by {by}', a_counting: 'Counting started', a_questions: '{n} questions for the team',
      a_ready: 'V{v} ready for checking', a_released: 'V{v} released to the team', a_issue: 'Issue reported by {by}',
      a_confirmed: 'Confirmed by {by}', a_answers: 'Answers sent by {by}', a_sentback: 'Sent back for changes: {note}',
      a_keep: 'Marked to keep for testing', a_unkeep: 'No longer kept for testing',

      check_title: 'To check', check_hint: 'Versions wait here until a reviewer releases them to the team.',
      check_none: 'Nothing waiting for a check.',
      rec_title: 'Records',
      rec_hint: 'Jobs whose files have been deleted, either after confirmation or because nobody confirmed. Only the project name, the dates and the takeoff summary are kept.',
      rec_read: 'Read', rec_none: 'No records yet.', rec_unconfirmed: 'Not confirmed',

      e_not_found: 'This job does not exist or you are not on its team.',
      e_reviewer: 'Only reviewers can do this.',
      e_server: 'The server did not answer ({s}). Try again in a minute.',
      e_refused: 'The request was refused.',
      e_upload: 'Upload of {name} stopped ({s}).',
      e_download: 'Download failed ({s}).',
      e_signed_out: 'Your sign-in has run out. Sign in again to carry on.',
      e_bad_request: 'The request was missing something. Reload the page and try again.',
      e_busy: 'The site is busy. Try again in a minute.',
      e_state: 'This job has moved on since you opened it. Reload the page.',
      e_upload_missing: 'Some files did not finish uploading: {names}. Send the job again.',
      e_details: 'Fill in your details first.',
      e_failed: 'Something went wrong on the server. Try again, and tell the site admin if it keeps happening.',

      scope: {
        'Data and voice': 'Data and voice', 'Wi-Fi': 'Wi-Fi', 'CCTV': 'CCTV', 'Access control': 'Access control',
        'Intercom': 'Intercom', 'Public address': 'Public address', 'Nurse call': 'Nurse call', 'AV': 'AV',
        'Fire alarm': 'Fire alarm', 'Parking guidance': 'Parking guidance'
      },
      spec: {
        cableRun: 'Average cable run', cableBox: 'Cable box length', panelPorts: 'Patch panel size',
        recordDays: 'Camera recording', recordHours: 'Recording per day', sparePorts: 'Spare switch ports'
      },
      unit: { m: 'm', ports: 'ports', days: 'days', hours: 'hours', '%': '%' },
      dept: {
        Sales: 'Sales', Presales: 'Presales', Projects: 'Projects', Engineering: 'Engineering',
        Operations: 'Operations', Management: 'Management', Other: 'Other'
      }
    },

    ar: {
      skip: 'انتقل إلى المحتوى',
      nav_jobs: 'الطلبات', nav_check: 'للمراجعة', nav_records: 'السجلات',
      nav_about: 'عن الخدمة', nav_terms: 'الشروط والقواعد', nav_profile: 'بياناتك', nav_main: 'القائمة الرئيسية',
      sign_in: 'تسجيل الدخول', sign_out: 'تسجيل الخروج',
      lang_switch: 'English', lang_switch_label: 'Show the site in English',
      theme_dark: 'داكن', theme_light: 'فاتح',
      theme_to_dark: 'التبديل إلى الوضع الداكن', theme_to_light: 'التبديل إلى الوضع الفاتح',
      demo_banner: 'وضع تجريبي. لا يُرفع أي ملف ترسله هنا، والطلبات المعروضة أمثلة.',
      demo_reset: 'إعادة ضبط الطلبات التجريبية', demo_was_reset: 'أُعيد ضبط الطلبات التجريبية',
      foot_for: 'لموظفي {company} أصحاب حسابات الشركة.',

      h_title: 'حصر الأجهزة وجداول الكميات من مخططات التيار الخفيف',
      h_lede: 'أرسل مخططات المشروع عبر هذا الموقع. يُحصر كل جهاز على اللوحات ويُحاط بدائرة ويُرقَّم، ثم يعود إليك جدول الكميات والمخططات المعلَّمة وملاحظات الحصر في الإصدار V1.',
      open_demo: 'افتح العرض التجريبي',
      demo_note: 'تسجيل الدخول عبر Google غير مفعّل بعد، لذا يعمل الموقع كعرض تجريبي ولا يُرفع أي ملف.',
      only_domain: 'تسجيل الدخول متاح لحسابات {d} فقط.',
      h_go_jobs: 'انتقل إلى طلباتك',
      h_sheet: 'لوحة للتوضيح', h_counted: 'المحصور: {n}',
      h_plan_label: 'مثال لمخطط طابق، تظهر فيه مخارج البيانات ونقاط الوصول اللاسلكية والكاميرات محاطة بدوائر حمراء ومرقمة.',
      h_sched: 'المحصور في هذه اللوحة', h_item: 'البند', h_qty: 'العدد',
      h_sym_data: 'مخرج بيانات', h_sym_ap: 'نقطة وصول لاسلكية', h_sym_cam: 'كاميرا مراقبة',
      h_plan_note: 'كل رمز محصور يُحاط بدائرة ويُرقَّم على المخطط، فيمكن تتبع كل بند في جدول الكميات إلى اللوحة.',
      h_out_title: 'ما يصلك', h_out_file: 'الملف', h_out_format: 'الصيغة', h_out_what: 'المحتوى',
      h_outs: [
        ['جدول الكميات', 'Excel', 'كميات كل نظام بتنسيق جدول الحصر المعتمد في الشركة.'],
        ['المخططات بعد الحصر', 'PDF', 'كل جهاز محصور محاط بدائرة ومرقَّم، لوحةً لوحة.'],
        ['ملاحظات الحصر', 'PDF', 'اللوحات المعتمدة، والقرارات المتخذة حيث كانت المخططات غير واضحة، وما بقي مفتوحاً.']
      ],
      h_out_after: 'إن وجدت خطأ فأبلغ عنه في صفحة الطلب، ويصلك التصحيح في الإصدار V2.',
      h_how_title: 'مراحل الطلب',
      h_steps: [
        ['الإرسال', 'أفلت ملف ZIP أو ملفات PDF، واختر نطاق العمل، وأضف مواصفات العميل إن وُجدت، مثل متوسط طول الكابل أو مدة تسجيل الكاميرات.'],
        ['الحصر', 'تُحصر المخططات. وإن بقي في إحدى اللوحات أمر غير واضح، كرمز غير موجود في مفتاح الرموز، يصل السؤال إلى صفحة الطلب ليجيب عنه فريقك.'],
        ['المراجعة', 'يراجع أحد المراجعين الإصدار V1 قبل أن يراه الفريق.'],
        ['التنزيل', 'ينزّل الفريق الإصدار V1، وتعود الملاحظات المرسلة من صفحة الطلب مصححة في الإصدار التالي.'],
        ['التأكيد', 'عندما يصبح الناتج سليماً أكّد الاستلام. تُحذف المخططات وكل ملفات الطلب بعد {days}، وإن لم يؤكد أحد الاستلام تُحذف بعد {days30} من اعتماد آخر إصدار. ويبقى اسم المشروع وملخص الحصر في السجلات.']
      ],
      h_sys_title: 'الأنظمة المشمولة', h_sys_note: 'اختر نظاماً أو أكثر عند إرسال الطلب.',
      h_next_title: 'المرحلة التالية: الحلول', h_next_tag: 'مخطط لها',
      h_next_body: 'الحصر هو الجزء الأول. والخطة أن يُبنى حل أولي من الكميات نفسها: كابلات UTP والألياف الضوئية، ولوحات التوصيل، ومنافذ المبدّلات، وسعة تخزين تسجيل الكاميرات، بحسب مواصفات العميل في الطلب وقائمة منتجات الشركة.',
      h_next_body2: 'ولهذا يطلب نموذج الإرسال من الآن متوسط طول الكابل وطول صندوق الكابل وسعة لوحة التوصيل ومدة التسجيل.',
      h_files_title: 'ملفاتك',
      h_files_body: 'تُحفظ الملفات المرفوعة في حساب Google Workspace الخاص بالشركة. ولا يفتح الطلب إلا من أرسله وأعضاء الفريق الذين يضيفهم والمراجعون. وتُحذف المخططات وكل ملفات الطلب بعد {days} من تأكيد الاستلام، وإن لم يؤكد أحد الاستلام تُحذف بعد {days30} من اعتماد آخر إصدار.',
      h_terms_link: 'اقرأ الشروط والقواعد',

      for_company: 'لصالح',
      gsi_unreadable: 'تعذّرت قراءة رد تسجيل الدخول من Google. حاول مرة أخرى.',
      not_company: '{email} ليس حساب شركة. سجّل الدخول بحساب {d}.',
      gsi_failed: 'تعذّر تحميل تسجيل الدخول عبر Google. تحقق من الاتصال ثم أعد تحميل الصفحة.',

      w_title: 'بياناتك',
      w_intro: 'قبل أول طلب، أكمل بياناتك واقرأ القواعد. يرى المراجعون وفريق كل طلب من طلباتك هذه البيانات.',
      w_intro_again: 'تغيّرت الشروط والقواعد منذ موافقتك عليها. اقرأها وأكّد للمتابعة.',
      w_edit_intro: 'يرى المراجعون وفريق كل طلب من طلباتك هذه البيانات.',
      pf_name: 'الاسم الكامل', pf_email: 'البريد الإلكتروني', pf_from_google: 'من حساب Google الخاص بك',
      pf_title: 'المسمى الوظيفي', pf_dept: 'القسم', pf_dept_pick: 'اختر القسم',
      pf_mobile: 'رقم الجوال', pf_mobile_hint: 'اختياري، ويُستخدم فقط للتواصل معك بشأن طلباتك.',
      pf_office: 'المكتب أو المدينة', pf_office_hint: 'اختياري.',
      pf_rules_title: 'أهم القواعد',
      rules: [
        'راجع الناتج مقابل المخططات قبل تسعيره أو إرساله إلى العميل.',
        'لا ترسل إلا ملفات مشاريع الشركة التي يحق لك مشاركتها داخل الشركة.',
        'أجب عن الأسئلة وأبلغ عن الملاحظات في صفحة الطلب لتبقى موثقة.',
        'تُحذف المخططات وملفات الطلب بعد {days} من تأكيد الاستلام، أو بعد {days30} من اعتماد آخر إصدار إن لم يؤكد أحد. نزّل ما تحتاجه قبل ذلك.',
        'استخدم حسابك الخاص ولا تشاركه مع أحد.'
      ],
      pf_accept: 'قرأت {terms} وأوافق عليها.', pf_terms_link: 'الشروط والقواعد',
      pf_save_first: 'حفظ ومتابعة', pf_save: 'حفظ التغييرات', pf_saved: 'حُفظت البيانات',
      pf_accepted_on: 'وافقت على الشروط والقواعد في {date}.',
      pf_missing: 'أكمل الحقول التالية: {list}.',
      pf_must_accept: 'ضع علامة في المربع للموافقة على الشروط والقواعد.',
      pf_mobile_bad: 'يمكن أن يحتوي رقم الجوال على أرقام ومسافات وعلامة + في أوله فقط.',

      terms_title: 'الشروط والقواعد',
      terms_updated: 'آخر تحديث {date}',
      terms_intro: 'تسري هذه الشروط على كل من يسجّل الدخول إلى {app}. وتوافق عليها عند تأكيد بياناتك في أول تسجيل دخول، ثم كلما تغيّرت.',
      terms: [
        { h: 'من يحق له استخدام الموقع', items: [
          'الموقع مخصص لموظفي {company} أصحاب حسابات Google التي تنتهي بـ {d}.',
          'سجّل الدخول بحسابك الخاص، ولا تشاركه ولا تسمح لغيرك بالعمل في جلستك.',
          'ينتهي الوصول عند مغادرتك الشركة، ويمكن سحبه في أي وقت عند مخالفة هذه القواعد.'
        ] },
        { h: 'ما يجوز إرساله', items: [
          'المخططات والمواصفات وجداول كميات العملاء الخاصة بمشاريع الشركة التي تحتاج إلى حصر.',
          'الصيغ المقبولة: ZIP، PDF، DWG، DXF، XLS، XLSX.',
          'لا ترسل ملفات شخصية، ولا ملفات لا علاقة لها بمشروع، ولا برامج أو نصوصاً برمجية أو ملفات تحتوي على وحدات ماكرو.',
          'إن كانت اتفاقية العميل تقيّد من يحق له الاطلاع على المخططات فتحقق قبل الإرسال، واذكر في الملاحظات إن كان لا يجوز الاحتفاظ بالمخططات للاختبار.',
          'عند تعديل المخططات أرسل المجموعة الجديدة كطلب جديد، واذكر رقم الطلب السابق في الملاحظات.'
        ] },
        { h: 'الناتج', items: [
          'جدول الكميات والمخططات بعد الحصر وملاحظات الحصر مسودة عمل لمن يعدّ عرض السعر.',
          'تتبع الكميات المخططات كما أُرسلت. اقرأ ملاحظات الحصر لمعرفة القرارات المتخذة حيث كانت المخططات غير واضحة.',
          'راجع الناتج مقابل المخططات قبل تسعيره أو إرساله إلى العميل، وتبقى {company} مسؤولة عن كل عرض سعر وكل تقديم.',
          'الناتج مخصص لأعمال الشركة، فلا تشاركه خارجها إلا ضمن عرض سعر أو تقديم يخص المشروع نفسه.',
          'يُستخدم التاريخ المطلوب لترتيب قائمة الانتظار، وهو تاريخ مستهدف فقط.'
        ] },
        { h: 'الأسئلة والملاحظات والإصدارات', items: [
          'أجب عن الأسئلة في صفحة الطلب لتبقى الإجابات محفوظة مع الطلب.',
          'أبلغ عن الملاحظات في صفحة الطلب. تعود التصحيحات في الإصدار التالي (V2 ثم V3 وهكذا)، وتبقى الإصدارات السابقة ظاهرة حتى حذف الملفات.',
          'يراجع أحد المراجعين كل إصدار قبل أن يراه الفريق.'
        ] },
        { h: 'الملفات والحذف', items: [
          'تُحفظ الملفات المرفوعة والناتج في حساب Google Workspace الخاص بالشركة وعلى الجهاز الذي يجري الحصر.',
          'لا يفتح الطلب إلا من أرسله وأعضاء الفريق الذين يضيفهم والمراجعون.',
          'عند تأكيد الاستلام تُحذف المخططات وكل ملفات الطلب من الموضعين بعد {days}.',
          'إن لم يؤكد أحد الاستلام تُحذف المخططات وكل ملفات الطلب بعد {days30} من اعتماد آخر إصدار، والإبلاغ عن ملاحظة يوقف ذلك حتى اعتماد الإصدار التالي. وتُظهر صفحة الطلب التاريخ، ويصل المرسِل والفريق بريد إلكتروني قبل الحذف بسبعة أيام وبيوم واحد.',
          'بعد الحذف يحتفظ السجل برقم الطلب واسم المشروع والمرسِل والتواريخ وملخص الحصر.',
          'يمكن للمراجع تحديد طلب للاحتفاظ بمخططاته لاختبار الحصر. وتُظهر صفحة الطلب ذلك عند حدوثه، ولا تُستخدم المخططات المحتفظ بها إلا داخل الشركة ولهذا الغرض فقط.'
        ] },
        { h: 'بياناتك وخصوصيتك', items: [
          'يزوّد Google الموقع باسمك وبريدك الإلكتروني، وتضيف في أول تسجيل دخول مسماك الوظيفي وقسمك، ورقم جوالك ومكتبك إن رغبت.',
          'تُظهر هذه البيانات من أرسل الطلب، وتُستخدم لإرسال تحديثات طلباتك إلى بريدك. ويراها المراجعون وفريق كل طلب من طلباتك.',
          'يحتفظ كل طلب بسجل نشاط يبيّن من فعل ماذا ومتى.',
          'لا يضع الموقع ملفات تعريف ارتباط للتتبع أو الإعلانات. ويحفظ متصفحك اختيارك للغة والمظهر، وتسجيل دخولك حتى تغلق التبويب.',
          'يمكنك تعديل بياناتك في أي وقت من صفحة «بياناتك».'
        ] },
        { h: 'إساءة الاستخدام', items: [
          'مشاركة حسابك، أو إرسال ملفات لا يحق لك مشاركتها، أو محاولة فتح طلبات الآخرين قد يؤدي إلى سحب وصولك، ويُتعامل معه وفق سياسات الشركة.'
        ] },
        { h: 'تعديل هذه الشروط', items: [
          'عند تعديل هذه الشروط يتغيّر التاريخ أعلاه، ويُطلب منك الموافقة عليها مرة أخرى عند تسجيل دخولك التالي.'
        ] }
      ],

      loading_jobs: 'جارٍ تحميل طلباتك', loading_job: 'جارٍ تحميل الطلب', loading: 'جارٍ التحميل',
      send_title: 'أرسل المخططات للحصر',
      your_jobs: 'طلباتك',
      no_jobs: 'لا توجد طلبات بعد. أفلت المخططات في الأعلى لإرسال أول طلب.',
      col_job: 'الطلب', col_project: 'المشروع', col_sent_by: 'المرسِل', col_sent: 'أُرسل', col_due: 'المطلوب في', col_status: 'الحالة',
      col_confirmed: 'تاريخ التأكيد', col_deleted: 'تاريخ الحذف', col_summary: 'الملخص',
      you: 'أنت',
      drop_main: 'أفلت ملف ZIP أو ملفات PDF أو DWG هنا',
      drop_sub: 'أو {pick}. يمكن إضافة جدول كميات العميل بصيغة Excel أيضاً.',
      drop_pick: 'اختر الملفات',
      remove: 'إزالة', remove_file: 'إزالة {name}',
      f_project: 'اسم المشروع', f_client: 'العميل أو الاستشاري', f_due: 'مطلوب بتاريخ', optional: 'اختياري',
      f_scope: 'نطاق العمل', f_team: 'فريق الطلب',
      f_team_hint: 'يرى أعضاء الفريق الطلب ويجيبون عن الأسئلة ويؤكدون الاستلام. افصل بين العناوين بفواصل.',
      specs_summary: 'مواصفات العميل، إن وُجدت',
      specs_hint: 'اترك الخانة فارغة لتُستخدم القيمة الافتراضية للشركة الظاهرة بالرمادي.',
      as_drawn: 'حسب المخطط',
      f_notes: 'ملاحظات للحصر',
      f_notes_hint: 'مثال: الطابقان الأرضي والأول فقط، أو استخدم صيغة جدول كميات العميل.',
      send_btn: 'إرسال للحصر',
      before_sending: 'قبل الإرسال:',
      p_files: 'أضف المخططات أولاً.',
      p_project: 'اكتب اسم المشروع.',
      p_scope: 'اختر بنداً واحداً على الأقل من نطاق العمل.',
      p_team: 'يجب أن تنتهي عناوين أعضاء الفريق بـ {d}: {list}.',
      uploading: 'جارٍ رفع {a} من {b}',
      sent_ok: 'تم الإرسال. الطلب {link} في قائمة الانتظار، وسيصلك بريد إلكتروني عند جاهزية V1.',
      sent_say: 'أُرسل للحصر',

      st_received: 'مستلم', st_counting: 'قيد الحصر', st_questions: 'أسئلة بانتظارك', st_checking: 'قيد المراجعة',
      st_ready: 'V{n} جاهز', st_ready_by: 'V{n} جاهز، أكّد قبل {date}', st_confirmed: 'مؤكَّد، تُحذف الملفات {date}',
      tr_received: 'الاستلام', tr_counting: 'الحصر', tr_checking: 'المراجعة', tr_ready: 'الجاهزية', tr_confirmed: 'التأكيد', tr_deleted: 'حذف الملفات',
      tr_flag: 'بانتظار إجاباتك', tr_label: 'مراحل الطلب',

      all_jobs: 'كل الطلبات',
      tb_label: 'بيانات الطلب', tb_no: 'رقم الطلب', tb_client: 'العميل أو الاستشاري', tb_sent_by: 'المرسِل', tb_sent: 'تاريخ الإرسال',
      tb_due: 'مطلوب بتاريخ', tb_scope: 'نطاق العمل', tb_team: 'الفريق', tb_specs: 'مواصفات العميل', tb_notes: 'ملاحظات',
      tb_files: 'المخططات المستلمة', tb_status: 'الحالة', none: 'لا يوجد', company_defaults: 'القيم الافتراضية للشركة',

      versions: 'الإصدارات', v_col: 'الإصدار', v_issued: 'تاريخ الإصدار', v_files: 'الملفات', v_note: 'ملاحظة',
      v_checking: 'الإصدار V1 قيد المراجعة، وسيصلك بريد إلكتروني عند اعتماده.',
      v_none: 'لم يصدر شيء بعد. يظهر V1 هنا مع جدول الكميات والمخططات بعد الحصر وملاحظات الحصر.',

      q_title: 'أسئلة من الحصر', q_done: 'تمت الإجابة عن الأسئلة',
      q_hint: 'يستمر الحصر بعد الإجابة عن هذه الأسئلة، ويمكن لأي عضو في الفريق الإجابة.',
      q_answered: 'الإجابة:', q_answer: 'الإجابة', q_send: 'إرسال الإجابات',
      q_empty: 'اكتب إجابة واحدة على الأقل قبل الإرسال.', q_say: 'أُرسلت الإجابات',

      r_title: 'تأكيد الاستلام',
      r_body: 'بعد تنزيل V{n} والتأكد من صحته، أكّد الاستلام هنا. بعد {days} تُحذف المخططات وكل ملفات الطلب نهائياً، ولا يبقى إلا اسم المشروع وملخص الحصر.',
      r_btn: 'تم الاستلام، كل شيء سليم',
      r_confirm: 'هل تؤكد استلام V{n} وصحته؟\n\nستُحذف كل ملفات الطلب، ومنها المخططات، نهائياً بعد {days}. نزّل ما تحتاجه أولاً.',
      r_say: 'تم التأكيد',
      r_clock: 'إن لم يؤكد أحد الاستلام فستُحذف المخططات وكل ملفات الطلب في {date}، بعد {days} من اعتماد V{n} (المتبقي {left}). الإبلاغ عن ملاحظة يوقف العدّ حتى صدور الإصدار التالي.',
      d_title: 'تم التأكيد',
      d_body: 'تم التأكيد في {a}. تُحذف الملفات في {b}، {when}. نزّل ما تحتاجه قبل ذلك.',
      d_tomorrow: 'أي غداً', d_in: 'أي بعد {days}',
      d_keep: 'حدّد أحد المراجعين هذا الطلب للاحتفاظ به للاختبار، لذا تبقى مخططاته بعد ذلك التاريخ.',

      i_title: 'الإبلاغ عن ملاحظة', i_what: 'ما الخطأ أو الناقص؟',
      i_hint: 'اذكر رقم اللوحة والبند إن أمكن. يصلك التصحيح في الإصدار التالي.',
      i_attach: 'أرفق مخططاً عليه ملاحظات أو تعليقات العميل',
      i_send: 'إرسال الملاحظة', i_empty: 'اكتب الملاحظة قبل الإرسال.', i_say: 'أُرسلت الملاحظة',
      i_list: 'الملاحظات المرسلة',

      rv_title: 'المراجع',
      rv_wait: 'الإصدار V{n} بانتظار مراجعتك، ولا يراه الفريق إلا بعد اعتماده.',
      rv_release: 'اعتماد V{n} وإرساله للفريق', rv_change: 'ما المطلوب تعديله', rv_back: 'إعادة للتعديل',
      rv_back_empty: 'اذكر المطلوب تعديله قبل الإعادة.',
      rv_keep: 'الاحتفاظ بالمخططات لاختبار أداة الحصر بعد حذف الطلب',
      rv_released: 'تم الاعتماد', rv_sent_back: 'أُعيد للتعديل',

      activity: 'سجل النشاط',
      a_sent: 'أرسله {by} للحصر', a_counting: 'بدأ الحصر', a_questions: 'أسئلة للفريق ({n})',
      a_ready: 'الإصدار V{v} جاهز للمراجعة', a_released: 'اعتُمد V{v} وأُرسل للفريق', a_issue: 'أبلغ {by} عن ملاحظة',
      a_confirmed: 'أكّده {by}', a_answers: 'أرسل {by} الإجابات', a_sentback: 'أُعيد للتعديل: {note}',
      a_keep: 'حُدّد للاحتفاظ به للاختبار', a_unkeep: 'أُلغي الاحتفاظ به للاختبار',

      check_title: 'للمراجعة', check_hint: 'تنتظر الإصدارات هنا حتى يعتمدها أحد المراجعين ويرسلها للفريق.',
      check_none: 'لا يوجد ما ينتظر المراجعة.',
      rec_title: 'السجلات',
      rec_hint: 'طلبات حُذفت ملفاتها بعد تأكيد الاستلام أو لعدم تأكيده. لا يبقى منها إلا اسم المشروع والتواريخ وملخص الحصر.',
      rec_read: 'عرض', rec_none: 'لا توجد سجلات بعد.', rec_unconfirmed: 'لم يؤكَّد',

      e_not_found: 'هذا الطلب غير موجود أو لست ضمن فريقه.',
      e_reviewer: 'هذا الإجراء متاح للمراجعين فقط.',
      e_server: 'لم يستجب الخادم ({s}). حاول مرة أخرى بعد دقيقة.',
      e_refused: 'رُفض الطلب.',
      e_upload: 'توقف رفع {name} ({s}).',
      e_download: 'تعذّر التنزيل ({s}).',
      e_signed_out: 'انتهت صلاحية تسجيل الدخول. سجّل الدخول مرة أخرى للمتابعة.',
      e_bad_request: 'الطلب ناقص. أعد تحميل الصفحة وحاول مرة أخرى.',
      e_busy: 'الموقع مشغول. حاول مرة أخرى بعد دقيقة.',
      e_state: 'تغيّرت حالة هذا الطلب منذ فتحته. أعد تحميل الصفحة.',
      e_upload_missing: 'لم يكتمل رفع بعض الملفات: {names}. أرسل الطلب مرة أخرى.',
      e_details: 'أكمل بياناتك أولاً.',
      e_failed: 'حدث خطأ في الخادم. حاول مرة أخرى، وأبلغ مسؤول الموقع إن تكرر ذلك.',

      scope: {
        'Data and voice': 'البيانات والصوت', 'Wi-Fi': 'الشبكة اللاسلكية (Wi-Fi)', 'CCTV': 'كاميرات المراقبة (CCTV)',
        'Access control': 'التحكم في الدخول', 'Intercom': 'الإنتركم', 'Public address': 'النداء العام',
        'Nurse call': 'نداء التمريض', 'AV': 'الصوتيات والمرئيات (AV)', 'Fire alarm': 'إنذار الحريق',
        'Parking guidance': 'توجيه المواقف'
      },
      spec: {
        cableRun: 'متوسط طول الكابل', cableBox: 'طول صندوق الكابل', panelPorts: 'سعة لوحة التوصيل',
        recordDays: 'مدة تسجيل الكاميرات', recordHours: 'ساعات التسجيل يومياً', sparePorts: 'منافذ احتياطية في المبدّلات'
      },
      unit: { m: 'م', ports: 'منفذ', days: 'يوم', hours: 'ساعة', '%': '%' },
      dept: {
        Sales: 'المبيعات', Presales: 'ما قبل البيع', Projects: 'المشاريع', Engineering: 'الهندسة',
        Operations: 'العمليات', Management: 'الإدارة', Other: 'أخرى'
      }
    }
  };

  let lang = document.documentElement.lang === 'ar' ? 'ar' : 'en';

  function fill(str, params) {
    return str.replace(/\{(\w+)\}/g, (m, k) => (params && params[k] != null ? String(params[k]) : m));
  }

  // Day counts read naturally in both languages.
  function days(n) {
    if (lang === 'en') return n === 1 ? '1 day' : n + ' days';
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومين';
    if (n >= 3 && n <= 10) return n + ' أيام';
    return n + ' يوماً';
  }

  window.I18N = {
    get lang() { return lang; },
    set(l) {
      lang = l === 'ar' ? 'ar' : 'en';
      const html = document.documentElement;
      html.lang = lang;
      html.dir = lang === 'ar' ? 'rtl' : 'ltr';
      try { localStorage.setItem('cc-lang', lang); } catch (e) { /* storage blocked */ }
    },
    t(key, params) {
      const s = S[lang][key] != null ? S[lang][key] : S.en[key];
      return typeof s === 'string' ? fill(s, params) : key;
    },
    // Lists and sections (home page steps, rules, terms) come back as they are stored.
    get(key) { return S[lang][key] != null ? S[lang][key] : S.en[key]; },
    has(key) { return typeof S.en[key] === 'string'; },
    fill,
    scope(v) { return S[lang].scope[v] || v; },
    spec(k) { return S[lang].spec[k] || k; },
    unit(u) { return S[lang].unit[u] || u; },
    dept(d) { return S[lang].dept[d] || d; },
    days,
    locale() { return lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB'; }
  };
})();
