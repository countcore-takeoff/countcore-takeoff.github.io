// Interface text in English and Arabic. The Arabic is a first draft for a native reader to check.
(function () {
  const S = {
    en: {
      skip: 'Skip to content',
      nav_projects: 'Projects', nav_check: 'To check', nav_records: 'Records', nav_products: 'Products', nav_people: 'People',
      nav_guide: 'How to use it', nav_shared: 'Shared with you',
      nav_about: 'About', nav_terms: 'Terms and rules', nav_profile: 'Your details', nav_main: 'Main',
      sign_in: 'Sign in', sign_out: 'Sign out',
      lang_switch: 'العربية', lang_switch_label: 'Show the site in Arabic',
      theme_dark: 'Dark', theme_light: 'Light',
      theme_to_dark: 'Switch to dark mode', theme_to_light: 'Switch to light mode',
      demo_banner: 'Demo mode. Nothing you send here is uploaded, and the projects shown are examples.',
      demo_reset: 'Reset the demo', demo_was_reset: 'Demo reset',
      svc_away: 'The takeoff PC has not been in touch since {when}. New projects wait in the queue until it is back.',
      svc_never: 'The takeoff PC has not checked in yet. New projects wait in the queue until it does.',
      foot_for: 'For {company} staff and the people they share projects with.',

      // home page
      h_title: 'Counts and BOQs from ELV drawings',
      h_lede: 'Start a project, add the people working on it and send the drawings. Every device on the sheets is counted, circled and numbered, and the BOQ, the completed drawings and the takeoff notes come back as V1. You can read them on the site or download them all in one zip.',
      open_demo: 'Open the demo',
      demo_note: 'Google sign-in is not connected yet, so the site runs as a demo. Nothing is uploaded.',
      only_domain: 'Staff sign in with their {d} Google account.',
      outsider_link: 'Not at {company}? If someone shared files with you, {link}.',
      outsider_link_text: 'sign in here',
      keep_signed_in: 'Keep me signed in on this device for {days}',
      keep_hint: 'Leave it unticked on a shared computer.',
      h_go_projects: 'Go to your projects',
      h_sheet: 'Example sheet', h_counted: 'Counted: {n}',
      h_plan_label: 'Example floor plan. Data outlets, wireless access points and cameras are circled and numbered in red.',
      h_sched: 'Counted on this sheet', h_item: 'Item', h_qty: 'Qty',
      h_sym_data: 'Data outlet', h_sym_ap: 'Wireless access point', h_sym_cam: 'CCTV camera',
      h_plan_note: 'Each counted symbol is circled and numbered on the drawing, so every BOQ line can be traced back to the sheet.',
      h_out_title: 'What comes back', h_out_file: 'File', h_out_format: 'Format', h_out_what: 'What is in it',
      h_outs: [
        ['BOQ', 'Excel', 'Quantities for each system in the company take-off sheet layout. You can also read it on the site.'],
        ['Completed drawings', 'PDF', 'Every counted device circled and numbered, sheet by sheet. The pages open on the site as well.'],
        ['Takeoff notes', 'PDF', 'The sheets used, the calls made where the drawings were unclear, and anything still open.'],
        ['All files', 'ZIP', 'Everything in the version in one download.']
      ],
      h_out_after: 'If something is wrong, report it on the project page and the fix comes back as V2.',
      h_how_title: 'How a project runs',
      h_steps: [
        ['Start', 'Press New project, add the people working on it, name it and send the drawings as one zip with the RFP and specifications.'],
        ['Count', 'The drawings are counted. If a sheet leaves something open, such as a symbol missing from the legend, the question comes to the project page.'],
        ['Check', 'A reviewer checks each version before the team sees it.'],
        ['Use', 'Read the BOQ and the completed drawings on the site, or download everything as a zip. Issues come back fixed in the next version.'],
        ['Confirm', 'Once the output is right, confirm receipt. The files are deleted {days} later, or {days30} after the latest version if nobody confirms. The project name and the takeoff summary stay on record.']
      ],
      h_sys_title: 'Systems covered', h_sys_note: 'Tick one or more when you start a project.',
      h_acc_title: 'How far to trust the counts',
      h_acc_body: 'The counts are not guaranteed. A reviewer checks every version before you see it, every counted device is circled and numbered so you can trace it, and the takeoff notes list each call made where the drawings were unclear. Check the output against the drawings before you price it.',
      h_acc_body2: 'The site records, system by system, how many lines of V1 still stood in the version that was finally confirmed. Reviewers can see that record under Records. It describes past projects and is no promise for the next one.',
      h_next_title: 'Next: solutions', h_next_tag: 'Planned',
      h_next_body: 'Counting is the first part. The plan is to build a first-pass solution from the same counts: cabling, patch panels, switch ports, recording storage and the AV equipment list, sized from the client specs and the company product list.',
      h_next_body2: 'That is why a new project already asks for the cable run, patch panel size, recording time, display size and preferred products.',
      h_files_title: 'Your files',
      h_files_body: 'Files stay in the company\'s Google Workspace and are never shared by link. Only the person who started the project, the collaborators they add, the takeoff team and anyone they share a part with can open them, and the site checks who is asking on every download. Every view and download is recorded on the project page.',
      h_files_body2: 'The drawings and every file for the project are deleted {days} after receipt is confirmed, or {days30} after the latest version is released if nobody confirms.',
      h_terms_link: 'Read the terms and rules',
      h_guide_link: 'Read how to use the site',

      gsi_unreadable: 'Google sign-in returned something unreadable. Try again.',
      not_company: '{email} is not a company account. Sign in with your {d} account.',
      gsi_failed: 'Google sign-in could not load. Check the connection and reload the page.',

      // people outside the company
      g_title: 'Files shared with you',
      g_intro: 'Someone at {company} shared part of a project with you. Sign in with the email address their invitation went to, and we will email you a 6-digit code.',
      g_email: 'Your email address', g_send_code: 'Email me a code',
      g_code_sent: 'If anything is shared with {email}, a code is on its way. It works for 10 minutes. Check the spam folder if it does not arrive.',
      g_code: 'Code from the email', g_verify: 'Sign in', g_other_email: 'Use another address',
      g_staff: 'Staff at {company} sign in with Google on the home page.',
      g_none: 'Nothing is shared with you right now. A share ends on the date the sender set, or earlier if they end it.',
      g_until: 'Shared by {by} until {date}', g_note: 'Note from {by}:',
      g_follow: 'The latest released version', g_version: 'V{n}', g_waiting: 'No version released yet. Come back when you get word from {by}.',
      g_drawings_in: 'Original drawings', g_view: 'Open', g_bad_email: 'Enter a full email address.', g_bad_code: 'The code has 6 digits.',
      g_demo_hint: 'Demo: use partner@example.com and the code 123456.',
      g_caution: 'The counts are a working draft and are not guaranteed. Please do not pass the files on.',
      g_agree_h: 'Before you open the files',
      g_agree_text: 'These files belong to {company} and its client. Agree to the note below once, before your first view or download.',
      g_agree_check: 'I will keep these files confidential and use them only for this project.',
      g_agree_btn: 'Agree and continue', g_agree_tick: 'Tick the box to agree first.', g_agreed: 'Thank you. The files are open to you now.',

      // details after sign-in
      w_title: 'Your details',
      w_intro: 'Before your first project, fill in your details and read the rules. Reviewers and the people on your projects see these details.',
      w_intro_again: 'The terms and rules have changed since you accepted them. Read them and confirm to carry on.',
      w_edit_intro: 'Reviewers and the people on your projects see these details.',
      pf_name: 'Full name', pf_email: 'Email', pf_from_google: 'From your Google account',
      pf_position: 'Position', pf_position_pick: 'Choose your position', pf_level: 'Level {n}',
      pf_position_hint: 'Pick the position you hold. An approver at the company checks it, and until it is approved you see only your own projects and the ones you are added to.',
      pf_dept: 'Department', pf_dept_pick: 'Choose a department',
      ps_waiting: 'You asked for {want}. It is waiting for approval, and until then you see only your own projects and the ones you are added to.',
      ps_change: 'You asked to change to {want}. Until it is approved your position stays {now}.',
      ps_approved: 'Approved position: {now}, since {date}.',
      ps_reach_3: 'This position lets you open every project sent by anyone in {dept}, with the same access as the sender.',
      ps_reach_4: 'This position lets you open every project in every department, with the same access as the sender.',
      ps_none: 'You have no approved position yet. Choose yours below and save. Until it is approved you see only your own projects and the ones you are added to.',
      ps_rejected: 'Your last request was not approved: {why}',
      pf_mobile: 'Mobile number', pf_mobile_hint: 'Optional. Used only to reach you about your projects.',
      pf_office: 'Office or city', pf_office_hint: 'Optional.',
      pf_updates: 'Email updates', pf_updates_all: 'Every update on my projects', pf_updates_action: 'Only when I need to act',
      pf_updates_hint: 'Questions, released versions, reminders before deletion and being added to a project always come by email.',
      pf_rules_title: 'The main rules',
      rules: [
        'Check the output against the drawings before pricing it or sending it to a client. The counts are not guaranteed.',
        'Send only company project files that you are allowed to share inside the company.',
        'Share a part of a project outside the company only with people working on it, and end the share when they are done.',
        'Answer questions and report issues on the project page, so they stay on record.',
        'The drawings and project files are deleted {days} after you confirm receipt, or {days30} after the latest version is released if nobody confirms. Download what you need first.',
        'Use your own account and do not share it.'
      ],
      pf_accept: 'I have read and accept the {terms}.', pf_terms_link: 'terms and rules',
      pf_save_first: 'Save and continue', pf_save: 'Save changes', pf_saved: 'Details saved',
      pf_accepted_on: 'You accepted the terms and rules on {date}.',
      pf_missing: 'Fill in {list}.',
      pf_must_accept: 'Tick the box to accept the terms and rules.',
      pf_mobile_bad: 'The mobile number can have digits, spaces and a + at the start.',
      pf_devices_h: 'Signed-in devices',
      pf_devices_body: 'If you signed in on a computer you no longer use, or lost a phone, sign out everywhere. Every device then has to sign in again, this one included.',
      pf_sign_out_all: 'Sign out everywhere', pf_sign_out_all_q: 'Sign out on every device, this one included?',

      // terms page
      terms_title: 'Terms and rules',
      terms_updated: 'Last updated {date}',
      terms_intro: 'These terms apply to everyone who signs in to {app}. Staff accept them when they confirm their details at first sign-in, and again whenever they change.',
      terms: [
        { h: 'Who can use the site', items: [
          'The site is for {company} staff with a {d} Google account, and for people outside the company that staff share part of a project with.',
          'Sign in with your own account. Do not share it or let someone else work in your session.',
          'Access ends when you leave the company, and can be removed at any time if these rules are broken.'
        ] },
        { h: 'What you may send', items: [
          'Drawings, RFPs, specifications and client BOQs for company projects that need a takeoff.',
          'Drawings: ZIP, PDF, DWG, DXF, XLS and XLSX. Documents: PDF, DOC, DOCX, XLS, XLSX, CSV, TXT, ZIP and PPTX.',
          'Send a drawing set as one zip. A set split into parts with shared areas can be counted twice if the parts arrive separately.',
          'Do not send personal files, files unrelated to a project, or programs, scripts and macro-enabled files.',
          'If a client agreement limits who may see the drawings, check before sending, and say in the notes if the drawings must not be kept for testing.',
          'When drawings are revised, start a new project for the new set and give the earlier project number in the notes.'
        ] },
        { h: 'The output', items: [
          'The BOQ, the completed drawings and the takeoff notes are a working draft for the person preparing the quotation.',
          'The counts are not guaranteed. {company} gives no warranty that they are complete or correct.',
          'Counts follow the drawings as they were sent. Read the takeoff notes for the calls made where the drawings were unclear.',
          'Check the output against the drawings before pricing it or sending it to a client. {company} stays responsible for every quotation and submittal.',
          'The needed-by date sets the order of the queue and is a target date only.'
        ] },
        { h: 'Questions, issues and versions', items: [
          'Answer questions on the project page so the answers stay with the project.',
          'Report issues on the project page. Fixes come back as the next version (V2, V3 and so on), and earlier versions stay listed until the files are deleted.',
          'A reviewer checks each version before the team sees it.',
          'Dates you enter for the project, answers, issues and receipt are kept beside the real time the site recorded.'
        ] },
        { h: 'People outside the company', items: [
          'You can share part of a project with a freelancer or a partner company working on it with you, for up to {max}. Share only what they need.',
          'They sign in with a code sent to their email and see only the parts you shared. They cannot see the rest of the project, other projects or anyone\'s details.',
          'You answer for what you share. End a share as soon as it is no longer needed.',
          'People at {company} are added as collaborators, never through a share.'
        ] },
        { h: 'Files, access and deletion', items: [
          'Uploads and output are stored in the company\'s Google Workspace and on the computer that runs the counts. Files are never shared by link.',
          'A project can be opened only by the person who started it, the collaborators they add, the takeoff team, the managers of the department of the person who started it and the directors of the company. Managers and directors reach projects this way only once an approver has approved their position. People outside the company see only what was shared with them.',
          'Every view and download, by anyone, is recorded and shown on the project page.',
          'When you confirm receipt, the drawings and every file for the project are deleted from both places {days} later.',
          'If nobody confirms receipt, the drawings and every file for the project are deleted {days30} after the latest version was released. Reporting an issue pauses this until the next version is released. The project page shows the date, and the team gets an email 7 days and 1 day before.',
          'After deletion the record keeps the project number, the project name, who sent it, the dates, the takeoff summary and the count of BOQ lines that changed between versions.',
          'A reviewer can mark a project to keep its drawings for testing the counting. The project page shows when this is done, and kept drawings are used only inside the company for that purpose.'
        ] },
        { h: 'Your details and privacy', items: [
          'Google gives the site your name and email. At first sign-in you add your position and department, and if you choose, a mobile number and office. An approver at the company checks your position before it counts.',
          'These details show who did what on a project and are used to email you updates. Reviewers, approvers and the people on your projects can see them.',
          'You stay signed in for 12 hours, or for {remember} if you tick Keep me signed in. Sign out everywhere, under Your details, ends every session at once.',
          'The site sets no tracking or advertising cookies. Your browser stores your language, theme and sign-in.',
          'You can change your details at any time under Your details.'
        ] },
        { h: 'Misuse', items: [
          'Sharing your account, sending or sharing files you have no right to, or trying to open other people\'s projects can lead to your access being removed, and is handled under company policy.'
        ] },
        { h: 'Changes to these terms', items: [
          'When these terms change, the date above changes and you are asked to accept them again at your next sign-in.'
        ] }
      ],

      // guide page
      gd_title: 'How to use the site',
      gd_intro: 'The short version: start a project, send the drawings as one zip with the RFP, answer questions, check what comes back, then confirm.',
      guide: [
        { h: 'Start a project', items: [
          'Press New project on the Projects page.',
          'Add the people working on it. Collaborators at {company} see the whole project. People outside the company, such as a freelancer or a partner company, see only the parts you tick, until the date you set.',
          'Name the project. The date is filled in with today; change it to the date on the request if it differs. The site keeps the real time of every change as well.'
        ] },
        { h: 'Send the drawings so they count well', items: [
          'Put the whole set into one zip and upload it in one go. When drawings come in parts (part A, part B) with areas shared between them, the count can keep the shared areas apart only if it sees every part together.',
          'Send the latest revision only, with the legend sheets. If several revisions are in the zip, say in the notes which one counts.',
          'Add the RFP, specifications and any client BOQ under Documents. The takeoff team picks product specs from them, such as camera resolution or cable category.',
          'For AV, send the room data sheets or AV schedule, reflected ceiling plans and elevations where you have them, and list the rooms in the notes if the drawings do not name them.',
          'Tick every system in scope and fill in the client specs you know. Leave the rest empty to use the company defaults.',
          'Under Preferred products, pick a maker or model where the client or the company has a preference. Leave a line on Decide from the RFP and specs and the takeoff team chooses.'
        ] },
        { h: 'While it is counted', items: [
          'Questions about the drawings come to the project page and by email. Anyone on the project can answer, and the count waits for the answers.',
          'The date on each answer is filled in with today. Change it if you got the answer earlier.'
        ] },
        { h: 'When a version is ready', items: [
          'Open the version on the project page to read the BOQ and page through the completed drawings, or press Download all to get every file in one zip.',
          'Check the counts against the drawings before you price anything. They are not guaranteed.',
          'If something is wrong, report an issue on the project page and attach a marked-up drawing. The deletion clock stops, and the fix comes back as the next version.'
        ] },
        { h: 'Confirm and close', items: [
          'When the output is right, press Received, all good. The files are deleted {days} later, so download what you need first.',
          'If nobody confirms, the files are deleted {days30} after the latest version is released. Reminders go out 7 days and 1 day before.',
          'The project name, the dates and the takeoff summary stay under Records.'
        ] },
        { h: 'Working with people outside the company', items: [
          'On the project page, under Shared outside the company, enter their email, tick what they may open and set an end date.',
          'Pick Always the latest released version and they get each new version as it is released, with nothing more to do.',
          'They get an email with the link and sign in with a code. End the share any time from the same place.'
        ] },
        { h: 'Keeping files safe', items: [
          'Tick Keep me signed in only on your own device.',
          'Lost a device? Go to Your details and press Sign out everywhere.',
          'Who opened the files, on each project page, lists every view and download with the time and the person.'
        ] }
      ],

      // projects list
      loading_projects: 'Loading your projects', loading_project: 'Loading the project', loading: 'Loading',
      pj_title: 'Projects', pj_new: 'New project',
      pj_search: 'Search by project, number, client or person',
      pj_show: 'Show', pj_f_all: 'All projects', pj_f_act: 'Waiting on you', pj_f_ready: 'Ready to use', pj_f_work: 'In progress', pj_f_done: 'Confirmed',
      pj_count: '{n} of {total}',
      pj_pos_waiting: 'Your position ({want}) is waiting for approval. Until then you see only your own projects and the ones you are added to.',
      pj_pos_none: 'You have no approved position yet. Choose yours in {link}.',
      pos_reach: 'You can open this project because of your position. The site records each time you open it or change something.',
      no_projects: 'No projects yet. Press New project to start one.', no_match: 'No projects match.',
      col_project_no: 'No.', col_project: 'Project', col_sent_by: 'Started by', col_date: 'Date', col_due: 'Needed by', col_status: 'Status',
      col_confirmed: 'Confirmed', col_deleted: 'Files deleted', col_summary: 'Summary',
      you: 'You',

      // new project
      np_title: 'New project',
      np_steps: ['People', 'Project', 'Files', 'Scope'],
      np_step_of: 'Step {i} of {n}',
      np_next: 'Next', np_back: 'Back', np_cancel: 'Cancel',
      np_people_h: 'Who works on this project',
      np_people_intro: 'You can also add people later from the project page.',
      np_team: 'Collaborators at {company}',
      np_team_hint: 'Addresses ending in {d}. They see the whole project, answer questions, report issues and confirm receipt.',
      np_add: 'Add', np_remove: 'Remove {email}',
      np_none_team: 'Only you so far.', np_none_outside: 'Nobody outside the company yet.',
      np_outside: 'People outside the company',
      np_outside_hint: 'A freelancer or a partner company. They never see the whole project, only what you tick, until the date you set. They sign in with a code sent to their email.',
      np_outside_email: 'Their email', np_outside_what: 'They may open', np_until: 'Until',
      part_input: 'The drawings you upload',
      part_boq: 'The BOQ of each released version',
      part_drawings: 'The completed drawings of each released version',
      part_zip: 'Every file of each released version',
      np_project_h: 'The project',
      f_project: 'Project name', f_client: 'Client or consultant', f_due: 'Needed by', optional: 'Optional',
      f_date: 'Date', f_date_hint: 'Today is filled in. Change it to the date on the request if it differs. The site also keeps the real time.',
      np_files_h: 'Drawings and documents',
      zip_advice_h: 'Send the drawings as one zip',
      zip_advice: 'Put the whole set into one zip and upload it in one go. When drawings come in parts (part A, part B and so on) with areas shared between them, the count can keep those areas apart only if it sees every part together. Parts sent separately can be counted twice.',
      zip_warn: 'You added {n} drawing files. If they are parts of one set, zip them together first so shared areas are not counted twice.',
      drop_main: 'Drop the drawings here',
      drop_sub: 'ZIP, PDF, DWG, DXF or Excel, or {pick}',
      drop_pick: 'choose files',
      docs_h: 'RFP, specifications and other documents',
      docs_hint: 'Optional. The takeoff team uses them to pick product specs, such as camera resolution or cable category. PDF, Word, Excel, CSV, text, PowerPoint or zip.',
      docs_pick: 'Add documents',
      np_legend: 'Does the drawing set include the legend?',
      np_legend_yes: 'Yes', np_legend_no: 'No', np_legend_unsure: 'Not sure',
      np_legend_note_no: 'The count goes ahead by symbol. The device names come once the legend is sent, so send it when you have it.',
      np_legend_note_unsure: 'The takeoff team looks for it first. If it is missing, the count goes by symbol and they ask you for it.',
      np_rfp: 'Is there an RFP or a specification for this project?',
      np_rfp_yes: 'Yes', np_rfp_no: 'No',
      np_rfp_add: 'Add it below so the takeoff team can pick products from it.',
      remove: 'Remove', remove_file: 'Remove {name}',
      np_scope_h: 'Scope, specs and products',
      f_scope: 'Systems in scope',
      specs_summary: 'Client specs, if the client gave any',
      specs_hint: 'Leave a box empty to use the company default shown in grey.',
      as_drawn: 'as drawn',
      pr_h: 'Preferred products',
      pr_hint: 'Lines left on Decide from the RFP and specs are chosen by the takeoff team from the documents you sent. Products the company prefers are listed first.',
      pr_decide: 'Decide from the RFP and specs', pr_any_model: 'Any model', pr_preferred: 'preferred',
      pr_empty: 'None of these on the company list yet.', pr_tick_scope: 'Tick a system above to choose products for it.',
      pr_maker: 'Maker', pr_model: 'Model',
      f_notes: 'Notes for the takeoff',
      f_notes_hint: 'For example: ground and first floor only, which revision counts, or the list of AV rooms.',
      send_btn: 'Send for takeoff',
      before_next: 'Before you go on:',
      p_files: 'Add the drawings.',
      p_legend: 'Say whether the drawing set includes the legend.',
      p_rfp: 'Say whether there is an RFP or a specification.',
      p_type: 'These files are not a type the site takes: {list}',
      p_project: 'Give the project a name.',
      p_date: 'Enter a date within a year of today.',
      p_scope: 'Tick at least one system.',
      p_team: 'Collaborators need {d} addresses: {list}.',
      p_email: 'This is not an email address: {list}.',
      p_outside_company: '{list} is at the company. Add them as a collaborator instead.',
      p_outside_parts: 'Tick what {email} may open.',
      p_until: 'Pick an end date for {email} within {max}.',
      uploading: 'Uploading {a} of {b}',
      sent_ok: 'Sent. {link} is in the queue. You will get an email when V1 is ready.',
      sent_shares: 'Invitations sent to {list}.',
      sent_share_failed: 'The project was sent, but sharing with {email} failed: {why} Share again from the project page.',
      sent_say: 'Sent for takeoff',

      st_received: 'Received', st_counting: 'Counting', st_questions: 'Questions for you', st_checking: 'Being checked',
      st_ready: 'V{n} ready', st_ready_by: 'V{n} ready, confirm by {date}', st_confirmed: 'Confirmed, files go {date}',
      tr_received: 'Received', tr_counting: 'Counting', tr_checking: 'Checking', tr_ready: 'Ready', tr_confirmed: 'Confirmed', tr_deleted: 'Files deleted',
      tr_flag: 'waiting on your answers', tr_label: 'Progress',

      // project page
      all_projects: 'All projects',
      tb_label: 'Project details', tb_no: 'Project no.', tb_client: 'Client or consultant', tb_sent_by: 'Started by',
      tb_date: 'Project date', tb_recorded: 'Sent', tb_due: 'Needed by', tb_scope: 'Scope', tb_team: 'Collaborators',
      tb_specs: 'Client specs', tb_products: 'Preferred products', tb_notes: 'Notes',
      tb_files: 'Drawings sent', tb_docs: 'Documents sent', tb_status: 'Status', none: 'None', company_defaults: 'Company defaults',
      decide_rfp: 'Decided from the RFP and specs',
      tb_legend: 'Legend in the set', tb_legend_yes: 'Yes', tb_legend_unsure: 'Not sure',
      tb_legend_no: 'No. Counted by symbol until the legend is sent.',
      tb_rfp: 'RFP or specification', tb_rfp_yes: 'Yes', tb_rfp_no: 'No',
      q_line: 'Number {place} of {of} in the takeoff queue. Expected around {date}.',
      q_estimate: 'This is an estimate, at about {days} for each project, counting Sunday to Thursday.',

      versions: 'Versions', v_col: 'Version', v_issued: 'Issued', v_files: 'Files', v_note: 'Note',
      v_view: 'View', v_zip: 'Download all', v_lines: '{n} BOQ lines', v_pages: '{n} pages',
      v_checking: 'V1 is being checked. You will get an email when it is released.',
      v_none: 'Nothing issued yet. V1 appears here with the BOQ, the completed drawings and the takeoff notes.',
      v_caution: 'The counts are a working draft and are not guaranteed. Check them against the drawings before pricing.',
      downloading: 'Downloading {name}: {a} of {b}',

      q_title: 'Questions from the takeoff', q_done: 'Questions answered',
      q_hint: 'The count carries on once these are answered. Anyone on the project can answer.',
      q_answered: 'Answered:', q_answer: 'Answer', q_send: 'Send answers',
      q_empty: 'Write at least one answer before sending.', q_say: 'Answers sent',
      f_date_given: 'Date', f_date_given_hint: 'Today is filled in. The site also records the real time.',
      date_given: 'date given {date}',

      r_title: 'Confirm receipt',
      r_body: 'When you have checked V{n} and it is right, confirm it here. {days} later the drawings and every file for this project are deleted for good. Only the project name and the takeoff summary are kept.',
      r_btn: 'Received, all good',
      r_confirm: 'Confirm that V{n} is received and correct?\n\nAll files for this project, drawings included, will be deleted for good in {days}. Download what you need first.',
      r_say: 'Confirmed',
      r_clock: 'If nobody confirms, the drawings and every file for this project are deleted on {date}, {days} after V{n} was released ({left} left). Reporting an issue stops the clock until the next version.',
      d_title: 'Confirmed',
      d_body: 'Confirmed on {a}. The files are deleted on {b}, {when}. Download anything you still need before then.',
      d_tomorrow: 'tomorrow', d_in: 'in {days}',
      d_keep: 'A reviewer marked this project to keep for testing, so its drawings stay after that date.',

      i_title: 'Report an issue', i_what: 'What is wrong or missing?',
      i_hint: 'Name the sheet and the item where you can. The fix comes back as the next version.',
      i_attach: 'Attach a marked-up drawing or the client comments',
      i_send: 'Send issue', i_empty: 'Describe the issue before sending.', i_say: 'Issue sent',
      i_list: 'Issues raised',

      team_h: 'Collaborators', team_edit: 'Change collaborators', team_save: 'Save collaborators', team_saved: 'Collaborators saved',
      team_only_owner: 'Only {email}, a manager of their department, a director or a reviewer can change the collaborators.',

      sh_h: 'Shared outside the company',
      sh_intro: 'Give a freelancer or a partner company access to part of this project. They see only what you tick, until the date you set, and sign in with a code sent to their email.',
      sh_email: 'Their email', sh_what: 'What they may open', sh_which: 'Which version',
      sh_follow: 'Always the latest released version', sh_only: 'V{n} only',
      sh_input: 'Original drawings', sh_boq: 'BOQ', sh_drawings: 'Completed drawings', sh_zip: 'Every file of the version (zip)',
      sh_until: 'Until', sh_note: 'Note for them', sh_btn: 'Share',
      sh_none: 'Nothing is shared outside the company.',
      sh_end: 'End share', sh_end_q: 'End {email}\'s access now?',
      sh_state_on: 'until {date}', sh_state_ended: 'ended {date}', sh_state_ran_out: 'ran out {date}',
      sh_made: 'Shared with {email}. They have an email with the link.', sh_ended: 'Share ended',
      sh_accepted: 'Agreed to keep the files confidential on {date}', sh_not_accepted: 'Has not agreed to the confidentiality note yet',
      sh_parts_follow: 'each released version', sh_parts_v: 'V{n}',
      sh_no_version: 'Nothing is released yet, so only the original drawings can be shared for now, or the latest version as it comes.',

      ax_h: 'Who opened the files', ax_btn: 'Show who opened the files',
      ax_none: 'Nobody has opened or downloaded the files yet.',
      ax: {
        'download': 'downloaded', 'guest download': 'downloaded (outside the company)', 'shared': 'shared',
        'share ended': 'ended a share', 'project sent': 'sent the project', 'files deleted': 'files deleted',
        'collaborators changed': 'changed the collaborators',
        'confidentiality accepted': 'agreed to keep the files confidential (outside the company)',
        'position access': '(through their position)'
      },
      ax_pos: {
        getJob: 'opened the project', viewVersion: 'opened a version', readFile: 'opened or downloaded a file',
        jobAccess: 'looked at who opened the files', answerQuestions: 'answered the questions',
        reportIssue: 'reported an issue', submitIssue: 'reported an issue', startUpload: 'added files',
        confirmReceipt: 'confirmed receipt', setTeam: 'changed the collaborators',
        createShare: 'shared outside the company', revokeShare: 'ended a share'
      },

      // people, for approvers
      pp_title: 'People',
      pp_intro: 'Everyone who has signed in to the site. A position counts once it is approved. Level 3 positions then reach every project in their department, and level 4 positions every project in the company. Another approver decides your own position.',
      pp_show: 'Show', pp_f_pending: 'Waiting for approval', pp_f_all: 'Everyone', pp_count: '{n} of {total}',
      pp_col_person: 'Person', pp_col_dept: 'Department', pp_col_asked: 'Asked for', pp_col_approved: 'Approved position',
      pp_col_status: 'Status', pp_col_seen: 'Last sign-in', pp_col_do: 'Actions',
      pp_st_pending: 'Waiting', pp_st_approved: 'Approved', pp_st_none: 'No position', pp_st_blocked: 'Blocked',
      pp_none: 'Nobody has signed in yet.', pp_none_waiting: 'No requests are waiting.',
      pp_old_title: 'Job title before positions: {title}', pp_was_dept: 'approved in {dept}',
      pp_last_no: 'Not approved last time: {why}', pp_by: '{by}, {date}', pp_never: 'Never',
      pp_self: 'Another approver decides your own position.',
      pp_approve: 'Approve', pp_set: 'Set a different position', pp_set_btn: 'Approve this position',
      pp_set_hint: 'They stay in {dept}. The position you pick is approved straight away.',
      pp_reject: 'Reject', pp_reject_btn: 'Reject request', pp_reason: 'Reason for rejecting, sent to them by email',
      pp_reason_need: 'Give a reason before rejecting.',
      pp_block: 'Block', pp_unblock: 'Unblock',
      pp_block_q: 'Block {name}? They are signed out and cannot sign in until someone unblocks them.',
      pp_unblock_q: 'Unblock {name}? They can sign in again.',
      pp_approved_say: 'Position approved for {name}', pp_rejected_say: 'Request from {name} rejected',
      pp_blocked_say: '{name} blocked', pp_unblocked_say: '{name} unblocked',

      rv_title: 'Reviewer',
      rv_wait: 'V{n} is waiting for your check. The team sees it once you release it.',
      rv_release: 'Release V{n} to the team', rv_change: 'What needs changing', rv_back: 'Send back',
      rv_back_empty: 'Say what needs changing before sending it back.',
      rv_keep: 'Keep the drawings for testing the counter after the project is deleted',
      rv_released: 'Released', rv_sent_back: 'Sent back', rv_view: 'Open V{n} to check it',

      activity: 'Activity',
      a_sent: 'Sent for takeoff by {by}', a_counting: 'Counting started', a_questions: '{n} questions for the team',
      a_ready: 'V{v} ready for checking', a_released: 'V{v} released to the team', a_issue: 'Issue reported by {by}',
      a_confirmed: 'Confirmed by {by}', a_answers: 'Answers sent by {by}', a_sentback: 'Sent back for changes: {note}',
      a_keep: 'Marked to keep for testing', a_unkeep: 'No longer kept for testing',
      a_shared: 'Shared with {to} by {by}', a_unshared: 'Share with {to} ended by {by}', a_team: 'Collaborators changed by {by}',

      // viewer
      vw_title: 'V{n}', vw_back: 'Back to the project', vw_boq: 'BOQ', vw_drawings: 'Completed drawings', vw_files: 'Files',
      vw_filter: 'Filter rows', vw_rows: '{n} rows', vw_sheet: 'Sheet',
      vw_page: 'Page {i} of {n}', vw_prev: 'Previous', vw_next: 'Next', vw_fit: 'Fit', vw_zoom_in: 'Zoom in', vw_zoom_out: 'Zoom out',
      vw_no_boq: 'This version has no BOQ to show here. Download the workbook from the files.',
      vw_no_pages: 'This version has no page images. Download the drawings from the files.',
      vw_loading_page: 'Loading the page',

      // products
      pd_title: 'Products',
      pd_intro: 'The company product list. When someone starts a project, the makers and models here are offered as preferred products, with the ones marked preferred first.',
      pd_search: 'Search by maker, model, name or category', pd_system: 'System', pd_all: 'All systems',
      pd_count: '{n} of {total} products', pd_more: 'Showing the first {n}. Narrow the search to see the rest.',
      pd_none: 'The list is empty.',
      pd_col_system: 'System', pd_col_category: 'Category', pd_col_maker: 'Maker', pd_col_model: 'Model or part no.',
      pd_col_name: 'Name', pd_col_notes: 'Notes', pd_col_pref: 'Preferred',
      pd_add_h: 'Add a product', pd_edit_h: 'Change a product', pd_save: 'Save product', pd_saved: 'Product saved',
      pd_edit: 'Change', pd_delete: 'Delete', pd_delete_q: 'Delete {name} from the list?', pd_deleted: 'Product deleted',
      pd_pref_yes: 'Preferred', pd_cancel: 'Cancel',
      pd_import_h: 'Add many at once',
      pd_import_steps: [
        'Download the template, or use your own sheet with the same column names in the first row.',
        'One product per row. System must be one of the systems on this site. Maker and Model are needed. Put yes under Preferred for products the company prefers.',
        'Choose the file below, or copy the rows in Excel (with the column names) and paste them into the box.',
        'Check the preview, then import. A product already on the list with the same maker and model is updated, not added twice.'
      ],
      pd_systems_are: 'The System column takes one of these names:',
      pd_template: 'Download the template', pd_file: 'Excel or CSV file', pd_paste: 'Or paste rows copied from Excel',
      pd_read: 'Read the pasted rows',
      pd_preview: '{n} rows read: {ok} ready, {bad} with problems.',
      pd_mode: 'How to import', pd_mode_add: 'Add to the list and update matches', pd_mode_replace: 'Replace the whole list',
      pd_replace_q: 'Replace the whole list of {n} products with these {m}?',
      pd_import_btn: 'Import {n} products', pd_importing: 'Importing {a} of {b}',
      pd_imported: '{added} added, {updated} updated, {skipped} skipped.',
      pd_row: 'Row {row}: {why}', pd_more_problems: 'and {n} more',
      pd_editors: 'Only reviewers can change the list. Ask a reviewer to add products.',
      pd_bad_file: 'This file could not be read. Save it as .xlsx or .csv and try again.',
      pd_no_rows: 'No product rows found. The first row needs the column names.',
      pd_missing_cols: 'The sheet needs these columns: {list}.',
      p_system: 'the system is not one on this site', p_maker: 'the maker is missing', p_model: 'the model or part number is missing',
      p_long: 'a value is too long', p_duplicate: 'that maker and model are already on the list', p_twice: 'the same maker and model are on an earlier row', p_full: 'the list is full',
      p_bad: 'the row could not be read',
      p_repeated: 'the name is one word repeated',
      pd_odd: '{n} rows have a name that is one word repeated. They will be imported, but fix them on the company list:',
      pd_odd_done: '{n} imported rows have a name that is one word repeated. Fix them on the company list:',

      check_title: 'To check', check_hint: 'Versions wait here until a reviewer releases them to the team.',
      check_none: 'Nothing waiting for a check.',
      rec_title: 'Records',
      rec_hint: 'Projects whose files have been deleted, after confirmation or because nobody confirmed. Only the project name, the dates and the takeoff summary are kept.',
      rec_read: 'Read', rec_none: 'No records yet.', rec_unconfirmed: 'Not confirmed',
      acc_h: 'Accuracy record',
      acc_intro: 'For each confirmed project with a BOQ preview, the lines of V1 compared with the version that was confirmed. A line counts as changed if its quantity changed, or it was added or removed. A project with several systems counts toward each of them.',
      acc_none: 'No confirmed project has a BOQ preview yet, so there is no figure. The record starts with the first one.',
      acc_note: 'This describes past projects. It is no promise for the next one, and the site does not show it to anyone but reviewers.',
      acc_system: 'System', acc_projects: 'Projects', acc_lines: 'V1 lines', acc_changed: 'Lines changed', acc_kept: 'V1 lines unchanged', acc_all: 'All systems',

      e_not_found: 'This project does not exist or you are not on it.',
      e_reviewer: 'Only reviewers can do this.',
      e_approver: 'Only approvers can do this.',
      e_own_position: 'Another approver has to decide your own position and access.',
      e_no_person: 'This person has not signed in to the site.',
      e_person_moved: 'This request changed since you opened the page. Reload it.',
      e_server: 'The server did not answer ({s}). Try again in a minute.',
      e_refused: 'The request was refused.',
      e_upload: 'Upload of {name} stopped ({s}).',
      e_download: 'Download failed ({s}).',
      e_signed_out: 'Your sign-in has run out. Sign in again to carry on.',
      e_bad_request: 'The request was missing something. Reload the page and try again.',
      e_busy: 'The site is busy. Try again in a minute.',
      e_state: 'This project has moved on since you opened it. Reload the page.',
      e_upload_missing: 'Some files did not finish uploading: {names}. Send them again.',
      e_details: 'Fill in your details first.',
      e_failed: 'Something went wrong on the server. Try again, and tell the site admin if it keeps happening.',
      e_use_google: 'Company accounts sign in with Google on the home page.',
      e_use_team: 'That address is at the company. Add them as a collaborator instead.',
      e_code_wrong: 'That code is wrong or has run out. Ask for a new one.',
      e_code_locked: 'Too many wrong tries. Ask for a new code.',
      e_too_many: 'Too many codes asked for. Wait an hour and try again.',
      e_product: 'The product was not saved: {why}.',
      e_accept_first: 'Agree to keep the files confidential before you open them.',

      scope: {
        'Data and voice': 'Data and voice', 'Wi-Fi': 'Wi-Fi', 'CCTV': 'CCTV', 'Access control': 'Access control',
        'Intercom': 'Intercom', 'Public address': 'Public address', 'Nurse call': 'Nurse call', 'AV': 'AV',
        'Fire alarm': 'Fire alarm', 'Parking guidance': 'Parking guidance'
      },
      spec: {
        cableRun: 'Average cable run', cableBox: 'Cable box length', panelPorts: 'Patch panel size', sparePorts: 'Spare switch ports',
        recordDays: 'Camera recording', recordHours: 'Recording per day', displaySize: 'Meeting room display', speakerSpacing: 'Ceiling speaker spacing'
      },
      unit: { m: 'm', ports: 'ports', days: 'days', hours: 'hours', '%': '%', in: 'inch' },
      slot: {
        utp: 'UTP cable', fibre: 'Fibre cable', outlet: 'Outlets and jacks', panel: 'Patch panels', cabinet: 'Cabinets', switch: 'Switches',
        ap: 'Access points', wlc: 'Wireless controller',
        ipcam: 'IP cameras', nvr: 'Recorders (NVR)', vms: 'Video management software', disk: 'Recording disks',
        acs: 'Door controllers', reader: 'Card readers', lock: 'Locks',
        intercom: 'Intercom', pa: 'Public address', nursecall: 'Nurse call', fire: 'Fire alarm', parking: 'Parking guidance',
        'av-display': 'Displays and video walls', 'av-projector': 'Projectors', 'av-switch': 'Switchers and presentation',
        'av-extend': 'Extenders', 'av-control': 'Control and touch panels', 'av-dsp': 'Audio processors (DSP)',
        'av-amp': 'Amplifiers', 'av-speaker': 'Speakers', 'av-mic': 'Microphones', 'av-vc': 'Video conferencing and cameras',
        'av-share': 'Wireless presentation', 'av-cubby': 'Table boxes', 'av-booking': 'Room booking panels', 'av-signage': 'Signage players'
      },
      dept: {
        Sales: 'Sales', Presales: 'Presales', Projects: 'Projects', Engineering: 'Engineering',
        Operations: 'Operations', Management: 'Management', Other: 'Other'
      }
    },

    ar: {
      skip: 'انتقل إلى المحتوى',
      nav_projects: 'المشاريع', nav_check: 'للمراجعة', nav_records: 'السجلات', nav_products: 'المنتجات', nav_people: 'الموظفون',
      nav_guide: 'طريقة الاستخدام', nav_shared: 'ما شورك معك',
      nav_about: 'عن الخدمة', nav_terms: 'الشروط والقواعد', nav_profile: 'بياناتك', nav_main: 'القائمة الرئيسية',
      sign_in: 'تسجيل الدخول', sign_out: 'تسجيل الخروج',
      lang_switch: 'English', lang_switch_label: 'Show the site in English',
      theme_dark: 'داكن', theme_light: 'فاتح',
      theme_to_dark: 'التبديل إلى الوضع الداكن', theme_to_light: 'التبديل إلى الوضع الفاتح',
      demo_banner: 'وضع تجريبي. لا يُرفع أي ملف ترسله هنا، والمشاريع المعروضة أمثلة.',
      demo_reset: 'إعادة ضبط العرض التجريبي', demo_was_reset: 'أُعيد ضبط العرض التجريبي',
      svc_away: 'لم يتصل جهاز الحصر منذ {when}. تنتظر المشاريع الجديدة في الدور حتى يعود.',
      svc_never: 'لم يتصل جهاز الحصر بعد. تنتظر المشاريع الجديدة في الدور حتى يتصل.',
      foot_for: 'لموظفي {company} ومن يشاركونهم المشاريع.',

      h_title: 'حصر الأجهزة وجداول الكميات من مخططات التيار الخفيف',
      h_lede: 'أنشئ مشروعاً، وأضف من يعملون عليه، وأرسل المخططات. يُحصر كل جهاز على اللوحات ويُحاط بدائرة ويُرقَّم، ثم يعود إليك جدول الكميات والمخططات بعد الحصر وملاحظات الحصر في الإصدار V1. يمكنك قراءتها في الموقع أو تنزيلها كلها في ملف ZIP واحد.',
      open_demo: 'افتح العرض التجريبي',
      demo_note: 'تسجيل الدخول عبر Google غير مفعّل بعد، لذا يعمل الموقع كعرض تجريبي ولا يُرفع أي ملف.',
      only_domain: 'يسجّل الموظفون الدخول بحساب Google الذي ينتهي بـ {d}.',
      outsider_link: 'لست من {company}؟ إن شاركك أحد ملفات، {link}.',
      outsider_link_text: 'سجّل الدخول من هنا',
      keep_signed_in: 'أبقني مسجّلاً على هذا الجهاز لمدة {days}',
      keep_hint: 'لا تضع العلامة على جهاز مشترك.',
      h_go_projects: 'انتقل إلى مشاريعك',
      h_sheet: 'لوحة للتوضيح', h_counted: 'المحصور: {n}',
      h_plan_label: 'مثال لمخطط طابق، تظهر فيه مخارج البيانات ونقاط الوصول اللاسلكية والكاميرات محاطة بدوائر حمراء ومرقمة.',
      h_sched: 'المحصور في هذه اللوحة', h_item: 'البند', h_qty: 'العدد',
      h_sym_data: 'مخرج بيانات', h_sym_ap: 'نقطة وصول لاسلكية', h_sym_cam: 'كاميرا مراقبة',
      h_plan_note: 'كل رمز محصور يُحاط بدائرة ويُرقَّم على المخطط، فيمكن تتبع كل بند في جدول الكميات إلى اللوحة.',
      h_out_title: 'ما يصلك', h_out_file: 'الملف', h_out_format: 'الصيغة', h_out_what: 'المحتوى',
      h_outs: [
        ['جدول الكميات', 'Excel', 'كميات كل نظام بتنسيق جدول الحصر المعتمد في الشركة، ويمكنك قراءته في الموقع أيضاً.'],
        ['المخططات بعد الحصر', 'PDF', 'كل جهاز محصور محاط بدائرة ومرقَّم، لوحةً لوحة، وتُفتح صفحاتها في الموقع كذلك.'],
        ['ملاحظات الحصر', 'PDF', 'اللوحات المعتمدة، والقرارات المتخذة حيث كانت المخططات غير واضحة، وما بقي مفتوحاً.'],
        ['كل الملفات', 'ZIP', 'كل ما في الإصدار في تنزيل واحد.']
      ],
      h_out_after: 'إن وجدت خطأ فأبلغ عنه في صفحة المشروع، ويصلك التصحيح في الإصدار V2.',
      h_how_title: 'مراحل المشروع',
      h_steps: [
        ['البدء', 'اضغط «مشروع جديد»، وأضف من يعملون عليه، وسمِّه، وأرسل المخططات في ملف ZIP واحد مع كراسة الطلب والمواصفات.'],
        ['الحصر', 'تُحصر المخططات. وإن بقي في إحدى اللوحات أمر غير واضح، كرمز غير موجود في مفتاح الرموز، يصل السؤال إلى صفحة المشروع.'],
        ['المراجعة', 'يراجع أحد المراجعين كل إصدار قبل أن يراه الفريق.'],
        ['الاستخدام', 'اقرأ جدول الكميات والمخططات بعد الحصر في الموقع، أو نزّل كل شيء في ملف ZIP. وتعود الملاحظات مصححة في الإصدار التالي.'],
        ['التأكيد', 'عندما يصبح الناتج سليماً أكّد الاستلام. تُحذف الملفات بعد {days}، أو بعد {days30} من آخر إصدار إن لم يؤكد أحد. ويبقى اسم المشروع وملخص الحصر في السجلات.']
      ],
      h_sys_title: 'الأنظمة المشمولة', h_sys_note: 'اختر نظاماً أو أكثر عند بدء المشروع.',
      h_acc_title: 'إلى أي حد يُعتمد على الأعداد',
      h_acc_body: 'الأعداد غير مضمونة. يراجع أحد المراجعين كل إصدار قبل أن تراه، ويُحاط كل جهاز محصور بدائرة ويُرقَّم لتتمكن من تتبعه، وتذكر ملاحظات الحصر كل قرار اتُّخذ حيث كانت المخططات غير واضحة. راجع الناتج مقابل المخططات قبل تسعيره.',
      h_acc_body2: 'يسجّل الموقع لكل نظام عدد بنود V1 التي بقيت كما هي في الإصدار الذي أُكّد في النهاية، ويرى المراجعون هذا السجل في صفحة السجلات. وهو وصف لمشاريع سابقة وليس وعداً للمشروع التالي.',
      h_next_title: 'المرحلة التالية: الحلول', h_next_tag: 'مخطط لها',
      h_next_body: 'الحصر هو الجزء الأول. والخطة أن يُبنى حل أولي من الكميات نفسها: الكابلات ولوحات التوصيل ومنافذ المبدّلات وسعة تخزين التسجيل وقائمة أجهزة الصوتيات والمرئيات، بحسب مواصفات العميل وقائمة منتجات الشركة.',
      h_next_body2: 'ولهذا يطلب المشروع الجديد من الآن متوسط طول الكابل وسعة لوحة التوصيل ومدة التسجيل ومقاس الشاشة والمنتجات المفضلة.',
      h_files_title: 'ملفاتك',
      h_files_body: 'تبقى الملفات في حساب Google Workspace الخاص بالشركة ولا تُشارك أبداً عبر رابط. ولا يفتحها إلا من بدأ المشروع والمشاركون الذين يضيفهم وفريق الحصر ومن يشاركه جزءاً منه، ويتحقق الموقع ممن يطلب الملف في كل تنزيل. ويُسجَّل كل عرض وتنزيل في صفحة المشروع.',
      h_files_body2: 'تُحذف المخططات وكل ملفات المشروع بعد {days} من تأكيد الاستلام، أو بعد {days30} من اعتماد آخر إصدار إن لم يؤكد أحد.',
      h_terms_link: 'اقرأ الشروط والقواعد',
      h_guide_link: 'اقرأ طريقة استخدام الموقع',

      gsi_unreadable: 'تعذّرت قراءة رد تسجيل الدخول من Google. حاول مرة أخرى.',
      not_company: '{email} ليس حساب شركة. سجّل الدخول بحساب {d}.',
      gsi_failed: 'تعذّر تحميل تسجيل الدخول عبر Google. تحقق من الاتصال ثم أعد تحميل الصفحة.',

      g_title: 'ملفات شوركت معك',
      g_intro: 'شاركك أحد موظفي {company} جزءاً من مشروع. سجّل الدخول بعنوان البريد الذي وصلته الدعوة، وسنرسل إليه رمزاً من 6 أرقام.',
      g_email: 'بريدك الإلكتروني', g_send_code: 'أرسل لي رمزاً',
      g_code_sent: 'إن كان هناك ما شورك مع {email} فالرمز في طريقه إليك، وهو صالح لمدة 10 دقائق. راجع مجلد الرسائل غير المرغوب فيها إن لم يصل.',
      g_code: 'الرمز الوارد في البريد', g_verify: 'تسجيل الدخول', g_other_email: 'استخدم عنواناً آخر',
      g_staff: 'يسجّل موظفو {company} الدخول عبر Google من الصفحة الرئيسية.',
      g_none: 'لا يوجد ما شورك معك الآن. تنتهي المشاركة في التاريخ الذي حدده المرسِل، أو قبله إن أنهاها.',
      g_until: 'شاركه {by} حتى {date}', g_note: 'ملاحظة من {by}:',
      g_follow: 'آخر إصدار معتمد', g_version: 'V{n}', g_waiting: 'لم يُعتمد أي إصدار بعد. عد عندما يبلغك {by}.',
      g_drawings_in: 'المخططات الأصلية', g_view: 'فتح', g_bad_email: 'اكتب عنوان بريد كاملاً.', g_bad_code: 'الرمز من 6 أرقام.',
      g_demo_hint: 'للتجربة: استخدم partner@example.com والرمز 123456.',
      g_caution: 'الأعداد مسودة عمل وغير مضمونة. نرجو عدم تمرير الملفات لغيرك.',
      g_agree_h: 'قبل أن تفتح الملفات',
      g_agree_text: 'هذه الملفات ملك لشركة {company} وعميلها. وافق على التعهد أدناه مرة واحدة قبل أول فتح أو تنزيل.',
      g_agree_check: 'أتعهد بالحفاظ على سرية هذه الملفات وعدم استخدامها إلا لهذا المشروع.',
      g_agree_btn: 'أوافق، متابعة', g_agree_tick: 'ضع العلامة في المربع للموافقة أولاً.', g_agreed: 'شكراً لك. الملفات متاحة لك الآن.',

      w_title: 'بياناتك',
      w_intro: 'قبل أول مشروع، أكمل بياناتك واقرأ القواعد. يرى المراجعون ومن يعملون معك على مشاريعك هذه البيانات.',
      w_intro_again: 'تغيّرت الشروط والقواعد منذ موافقتك عليها. اقرأها وأكّد للمتابعة.',
      w_edit_intro: 'يرى المراجعون ومن يعملون معك على مشاريعك هذه البيانات.',
      pf_name: 'الاسم الكامل', pf_email: 'البريد الإلكتروني', pf_from_google: 'من حساب Google الخاص بك',
      pf_position: 'المنصب', pf_position_pick: 'اختر منصبك', pf_level: 'المستوى {n}',
      pf_position_hint: 'اختر المنصب الذي تشغله. يراجعه أحد المعتمِدين في الشركة، وإلى أن يُعتمد ترى مشاريعك والمشاريع المضاف إليها فقط.',
      pf_dept: 'القسم', pf_dept_pick: 'اختر القسم',
      ps_waiting: 'طلبت منصب {want}، وهو بانتظار الاعتماد. وإلى ذلك الحين ترى مشاريعك والمشاريع المضاف إليها فقط.',
      ps_change: 'طلبت التغيير إلى {want}. وإلى أن يُعتمد يبقى منصبك {now}.',
      ps_approved: 'المنصب المعتمد: {now}، منذ {date}.',
      ps_reach_3: 'يتيح لك هذا المنصب فتح كل مشروع أرسله أي شخص في {dept}، بنفس صلاحيات المرسل.',
      ps_reach_4: 'يتيح لك هذا المنصب فتح كل مشروع في كل الأقسام، بنفس صلاحيات المرسل.',
      ps_none: 'ليس لديك منصب معتمد بعد. اختر منصبك أدناه واحفظ. وإلى أن يُعتمد ترى مشاريعك والمشاريع المضاف إليها فقط.',
      ps_rejected: 'لم يُعتمد طلبك الأخير: {why}',
      pf_mobile: 'رقم الجوال', pf_mobile_hint: 'اختياري، ويُستخدم فقط للتواصل معك بشأن مشاريعك.',
      pf_office: 'المكتب أو المدينة', pf_office_hint: 'اختياري.',
      pf_updates: 'رسائل التحديث', pf_updates_all: 'كل تحديث على مشاريعي', pf_updates_action: 'فقط عندما يلزمني إجراء',
      pf_updates_hint: 'تصلك دائماً بالبريد الأسئلة والإصدارات المعتمدة والتذكير قبل الحذف وإضافتك إلى مشروع.',
      pf_rules_title: 'أهم القواعد',
      rules: [
        'راجع الناتج مقابل المخططات قبل تسعيره أو إرساله إلى العميل، فالأعداد غير مضمونة.',
        'لا ترسل إلا ملفات مشاريع الشركة التي يحق لك مشاركتها داخل الشركة.',
        'لا تشارك جزءاً من مشروع خارج الشركة إلا مع من يعمل عليه، وأنهِ المشاركة عند انتهاء عمله.',
        'أجب عن الأسئلة وأبلغ عن الملاحظات في صفحة المشروع لتبقى موثقة.',
        'تُحذف المخططات وملفات المشروع بعد {days} من تأكيد الاستلام، أو بعد {days30} من اعتماد آخر إصدار إن لم يؤكد أحد. نزّل ما تحتاجه قبل ذلك.',
        'استخدم حسابك الخاص ولا تشاركه مع أحد.'
      ],
      pf_accept: 'قرأت {terms} وأوافق عليها.', pf_terms_link: 'الشروط والقواعد',
      pf_save_first: 'حفظ ومتابعة', pf_save: 'حفظ التغييرات', pf_saved: 'حُفظت البيانات',
      pf_accepted_on: 'وافقت على الشروط والقواعد في {date}.',
      pf_missing: 'أكمل الحقول التالية: {list}.',
      pf_must_accept: 'ضع علامة في المربع للموافقة على الشروط والقواعد.',
      pf_mobile_bad: 'يمكن أن يحتوي رقم الجوال على أرقام ومسافات وعلامة + في أوله فقط.',
      pf_devices_h: 'الأجهزة المسجّل دخولك عليها',
      pf_devices_body: 'إن سجّلت الدخول على جهاز لم تعد تستخدمه أو فقدت هاتفك، فسجّل الخروج من كل الأجهزة. وسيلزم كل جهاز، ومنه هذا الجهاز، تسجيل الدخول من جديد.',
      pf_sign_out_all: 'تسجيل الخروج من كل الأجهزة', pf_sign_out_all_q: 'هل تريد تسجيل الخروج من كل الأجهزة، ومنها هذا الجهاز؟',

      terms_title: 'الشروط والقواعد',
      terms_updated: 'آخر تحديث {date}',
      terms_intro: 'تسري هذه الشروط على كل من يسجّل الدخول إلى {app}. ويوافق عليها الموظفون عند تأكيد بياناتهم في أول تسجيل دخول، ثم كلما تغيّرت.',
      terms: [
        { h: 'من يحق له استخدام الموقع', items: [
          'الموقع مخصص لموظفي {company} أصحاب حسابات Google التي تنتهي بـ {d}، ولمن يشاركهم الموظفون جزءاً من مشروع من خارج الشركة.',
          'سجّل الدخول بحسابك الخاص، ولا تشاركه ولا تسمح لغيرك بالعمل في جلستك.',
          'ينتهي الوصول عند مغادرتك الشركة، ويمكن سحبه في أي وقت عند مخالفة هذه القواعد.'
        ] },
        { h: 'ما يجوز إرساله', items: [
          'المخططات وكراسات الطلب والمواصفات وجداول كميات العملاء الخاصة بمشاريع الشركة التي تحتاج إلى حصر.',
          'المخططات: ZIP وPDF وDWG وDXF وXLS وXLSX. والمستندات: PDF وDOC وDOCX وXLS وXLSX وCSV وTXT وZIP وPPTX.',
          'أرسل مجموعة المخططات في ملف ZIP واحد، فالمجموعة المقسمة إلى أجزاء تشترك في مناطق قد تُحصر مرتين إن وصلت أجزاؤها منفصلة.',
          'لا ترسل ملفات شخصية، ولا ملفات لا علاقة لها بمشروع، ولا برامج أو نصوصاً برمجية أو ملفات تحتوي على وحدات ماكرو.',
          'إن كانت اتفاقية العميل تقيّد من يحق له الاطلاع على المخططات فتحقق قبل الإرسال، واذكر في الملاحظات إن كان لا يجوز الاحتفاظ بالمخططات للاختبار.',
          'عند تعديل المخططات ابدأ مشروعاً جديداً للمجموعة الجديدة، واذكر رقم المشروع السابق في الملاحظات.'
        ] },
        { h: 'الناتج', items: [
          'جدول الكميات والمخططات بعد الحصر وملاحظات الحصر مسودة عمل لمن يعدّ عرض السعر.',
          'الأعداد غير مضمونة، ولا تقدّم {company} أي ضمان لاكتمالها أو صحتها.',
          'تتبع الكميات المخططات كما أُرسلت. اقرأ ملاحظات الحصر لمعرفة القرارات المتخذة حيث كانت المخططات غير واضحة.',
          'راجع الناتج مقابل المخططات قبل تسعيره أو إرساله إلى العميل، وتبقى {company} مسؤولة عن كل عرض سعر وكل تقديم.',
          'يُستخدم التاريخ المطلوب لترتيب قائمة الانتظار، وهو تاريخ مستهدف فقط.'
        ] },
        { h: 'الأسئلة والملاحظات والإصدارات', items: [
          'أجب عن الأسئلة في صفحة المشروع لتبقى الإجابات محفوظة معه.',
          'أبلغ عن الملاحظات في صفحة المشروع. تعود التصحيحات في الإصدار التالي (V2 ثم V3 وهكذا)، وتبقى الإصدارات السابقة ظاهرة حتى حذف الملفات.',
          'يراجع أحد المراجعين كل إصدار قبل أن يراه الفريق.',
          'تُحفظ التواريخ التي تدخلها للمشروع والإجابات والملاحظات والاستلام بجانب الوقت الفعلي الذي سجّله الموقع.'
        ] },
        { h: 'من هم خارج الشركة', items: [
          'يمكنك مشاركة جزء من مشروع مع مستقل أو شركة شريكة تعمل معك عليه لمدة أقصاها {max}. شارك ما يحتاجونه فقط.',
          'يسجّلون الدخول برمز يُرسل إلى بريدهم، ولا يرون إلا الأجزاء التي شاركتها، فلا يرون بقية المشروع ولا المشاريع الأخرى ولا بيانات أحد.',
          'أنت مسؤول عما تشاركه. أنهِ المشاركة حين لا تعود لازمة.',
          'يُضاف موظفو {company} مشاركين في المشروع، ولا يُشارك معهم عبر المشاركة الخارجية.'
        ] },
        { h: 'الملفات والوصول والحذف', items: [
          'تُحفظ الملفات المرفوعة والناتج في حساب Google Workspace الخاص بالشركة وعلى الجهاز الذي يجري الحصر، ولا تُشارك أبداً عبر رابط.',
          'لا يفتح المشروع إلا من بدأه والمشاركون الذين يضيفهم وفريق الحصر ومديرو قسم من بدأه والمديرون التنفيذيون في الشركة. ولا يصل المديرون والمديرون التنفيذيون إلى المشاريع بهذه الطريقة إلا بعد اعتماد مناصبهم. ولا يرى من هم خارج الشركة إلا ما شورك معهم.',
          'يُسجَّل كل عرض وتنزيل، أياً كان صاحبه، ويظهر في صفحة المشروع.',
          'عند تأكيد الاستلام تُحذف المخططات وكل ملفات المشروع من الموضعين بعد {days}.',
          'إن لم يؤكد أحد الاستلام تُحذف المخططات وكل ملفات المشروع بعد {days30} من اعتماد آخر إصدار، والإبلاغ عن ملاحظة يوقف ذلك حتى اعتماد الإصدار التالي. وتُظهر صفحة المشروع التاريخ، ويصل الفريق بريد إلكتروني قبل الحذف بسبعة أيام وبيوم واحد.',
          'بعد الحذف يحتفظ السجل برقم المشروع واسمه والمرسِل والتواريخ وملخص الحصر وعدد بنود جدول الكميات التي تغيّرت بين الإصدارات.',
          'يمكن للمراجع تحديد مشروع للاحتفاظ بمخططاته لاختبار الحصر. وتُظهر صفحة المشروع ذلك عند حدوثه، ولا تُستخدم المخططات المحتفظ بها إلا داخل الشركة ولهذا الغرض فقط.'
        ] },
        { h: 'بياناتك وخصوصيتك', items: [
          'يزوّد Google الموقع باسمك وبريدك الإلكتروني، وتضيف في أول تسجيل دخول منصبك وقسمك، ورقم جوالك ومكتبك إن رغبت. ويراجع أحد المعتمِدين في الشركة منصبك قبل أن يُحتسب.',
          'تُظهر هذه البيانات من فعل ماذا في المشروع، وتُستخدم لإرسال التحديثات إلى بريدك. ويراها المراجعون والمعتمِدون ومن يعملون معك على مشاريعك.',
          'تبقى مسجّلاً لمدة 12 ساعة، أو لمدة {remember} إن اخترت «أبقني مسجّلاً». وينهي «تسجيل الخروج من كل الأجهزة» في صفحة «بياناتك» كل الجلسات دفعة واحدة.',
          'لا يضع الموقع ملفات تعريف ارتباط للتتبع أو الإعلانات. ويحفظ متصفحك اختيارك للغة والمظهر وتسجيل دخولك.',
          'يمكنك تعديل بياناتك في أي وقت من صفحة «بياناتك».'
        ] },
        { h: 'إساءة الاستخدام', items: [
          'مشاركة حسابك، أو إرسال ملفات أو مشاركتها دون حق، أو محاولة فتح مشاريع الآخرين قد يؤدي إلى سحب وصولك، ويُتعامل معه وفق سياسات الشركة.'
        ] },
        { h: 'تعديل هذه الشروط', items: [
          'عند تعديل هذه الشروط يتغيّر التاريخ أعلاه، ويُطلب منك الموافقة عليها مرة أخرى عند تسجيل دخولك التالي.'
        ] }
      ],

      gd_title: 'طريقة استخدام الموقع',
      gd_intro: 'باختصار: ابدأ مشروعاً، وأرسل المخططات في ملف ZIP واحد مع كراسة الطلب، وأجب عن الأسئلة، وراجع ما يعود إليك، ثم أكّد الاستلام.',
      guide: [
        { h: 'ابدأ مشروعاً', items: [
          'اضغط «مشروع جديد» في صفحة المشاريع.',
          'أضف من يعملون عليه. يرى المشاركون من {company} المشروع كاملاً، أما من هم خارج الشركة، كالمستقل أو الشركة الشريكة، فلا يرون إلا الأجزاء التي تختارها حتى التاريخ الذي تحدده.',
          'سمِّ المشروع. يُملأ التاريخ بتاريخ اليوم، فغيّره إلى تاريخ الطلب إن اختلف. ويحفظ الموقع أيضاً الوقت الفعلي لكل تغيير.'
        ] },
        { h: 'أرسل المخططات بطريقة تضمن حصراً جيداً', items: [
          'ضع المجموعة كاملة في ملف ZIP واحد وارفعها دفعة واحدة. فحين تأتي المخططات أجزاءً (الجزء A والجزء B) تشترك في مناطق، لا يمكن للحصر الفصل بين المناطق المشتركة إلا إذا رأى الأجزاء كلها معاً.',
          'أرسل آخر مراجعة فقط مع لوحات مفتاح الرموز. وإن كان في الملف أكثر من مراجعة فاذكر في الملاحظات أيها المعتمدة.',
          'أضف كراسة الطلب والمواصفات وأي جدول كميات من العميل تحت «المستندات». يختار فريق الحصر مواصفات المنتجات منها، كدقة الكاميرا أو فئة الكابل.',
          'للصوتيات والمرئيات، أرسل بطاقات بيانات الغرف أو جدول الأجهزة ومخططات الأسقف والواجهات إن توفرت، واذكر الغرف في الملاحظات إن لم تُسمِّها المخططات.',
          'اختر كل نظام ضمن النطاق، واكتب مواصفات العميل التي تعرفها، واترك الباقي فارغاً لتُستخدم القيم الافتراضية للشركة.',
          'في «المنتجات المفضلة» اختر الصانع أو الطراز حيث يكون للعميل أو للشركة تفضيل. واترك البند على «يُحدَّد من كراسة الطلب والمواصفات» ليختار فريق الحصر.'
        ] },
        { h: 'أثناء الحصر', items: [
          'تصل الأسئلة حول المخططات إلى صفحة المشروع وبالبريد. يمكن لأي مشارك في المشروع الإجابة، والحصر ينتظر الإجابات.',
          'يُملأ تاريخ كل إجابة بتاريخ اليوم، فغيّره إن وصلتك الإجابة قبل ذلك.'
        ] },
        { h: 'عندما يجهز الإصدار', items: [
          'افتح الإصدار في صفحة المشروع لقراءة جدول الكميات وتصفح المخططات بعد الحصر، أو اضغط «تنزيل الكل» لتحصل على كل الملفات في ملف ZIP واحد.',
          'راجع الأعداد مقابل المخططات قبل أي تسعير، فهي غير مضمونة.',
          'إن وجدت خطأ فأبلغ عنه في صفحة المشروع وأرفق مخططاً عليه ملاحظاتك. يتوقف عدّ الحذف، ويعود التصحيح في الإصدار التالي.'
        ] },
        { h: 'التأكيد والإغلاق', items: [
          'عندما يصبح الناتج سليماً اضغط «تم الاستلام، كل شيء سليم». تُحذف الملفات بعد {days}، فنزّل ما تحتاجه أولاً.',
          'إن لم يؤكد أحد تُحذف الملفات بعد {days30} من اعتماد آخر إصدار، ويصل تذكير قبل ذلك بسبعة أيام وبيوم واحد.',
          'يبقى اسم المشروع والتواريخ وملخص الحصر في السجلات.'
        ] },
        { h: 'العمل مع من هم خارج الشركة', items: [
          'في صفحة المشروع، تحت «المشاركة خارج الشركة»، اكتب بريدهم واختر ما يمكنهم فتحه وحدد تاريخ الانتهاء.',
          'اختر «آخر إصدار معتمد دائماً» ليصلهم كل إصدار جديد عند اعتماده دون أي خطوة أخرى.',
          'يصلهم بريد فيه الرابط، ويسجّلون الدخول برمز. ويمكنك إنهاء المشاركة في أي وقت من المكان نفسه.'
        ] },
        { h: 'حماية الملفات', items: [
          'لا تختر «أبقني مسجّلاً» إلا على جهازك الخاص.',
          'فقدت جهازاً؟ انتقل إلى «بياناتك» واضغط «تسجيل الخروج من كل الأجهزة».',
          'تعرض «من فتح الملفات» في كل صفحة مشروع كل عرض وتنزيل مع الوقت وصاحبه.'
        ] }
      ],

      loading_projects: 'جارٍ تحميل مشاريعك', loading_project: 'جارٍ تحميل المشروع', loading: 'جارٍ التحميل',
      pj_title: 'المشاريع', pj_new: 'مشروع جديد',
      pj_search: 'ابحث باسم المشروع أو رقمه أو العميل أو الشخص',
      pj_show: 'عرض', pj_f_all: 'كل المشاريع', pj_f_act: 'بانتظارك', pj_f_ready: 'جاهزة للاستخدام', pj_f_work: 'قيد العمل', pj_f_done: 'مؤكَّدة',
      pj_count: '{n} من {total}',
      pj_pos_waiting: 'منصبك ({want}) بانتظار الاعتماد. وإلى ذلك الحين ترى مشاريعك والمشاريع المضاف إليها فقط.',
      pj_pos_none: 'ليس لديك منصب معتمد بعد. اختر منصبك في {link}.',
      pos_reach: 'تستطيع فتح هذا المشروع بحكم منصبك. يسجّل الموقع كل مرة تفتحه فيها أو تغيّر فيه شيئًا.',
      no_projects: 'لا توجد مشاريع بعد. اضغط «مشروع جديد» لبدء أول مشروع.', no_match: 'لا توجد مشاريع مطابقة.',
      col_project_no: 'الرقم', col_project: 'المشروع', col_sent_by: 'بدأه', col_date: 'التاريخ', col_due: 'المطلوب في', col_status: 'الحالة',
      col_confirmed: 'تاريخ التأكيد', col_deleted: 'تاريخ الحذف', col_summary: 'الملخص',
      you: 'أنت',

      np_title: 'مشروع جديد',
      np_steps: ['الأشخاص', 'المشروع', 'الملفات', 'النطاق'],
      np_step_of: 'الخطوة {i} من {n}',
      np_next: 'التالي', np_back: 'السابق', np_cancel: 'إلغاء',
      np_people_h: 'من يعمل على هذا المشروع',
      np_people_intro: 'يمكنك أيضاً إضافة أشخاص لاحقاً من صفحة المشروع.',
      np_team: 'مشاركون من {company}',
      np_team_hint: 'عناوين تنتهي بـ {d}. يرون المشروع كاملاً، ويجيبون عن الأسئلة، ويبلغون عن الملاحظات، ويؤكدون الاستلام.',
      np_add: 'إضافة', np_remove: 'إزالة {email}',
      np_none_team: 'أنت فقط حتى الآن.', np_none_outside: 'لا أحد من خارج الشركة حتى الآن.',
      np_outside: 'من هم خارج الشركة',
      np_outside_hint: 'مستقل أو شركة شريكة. لا يرون المشروع كاملاً أبداً، بل ما تختاره فقط، حتى التاريخ الذي تحدده. ويسجّلون الدخول برمز يُرسل إلى بريدهم.',
      np_outside_email: 'بريدهم', np_outside_what: 'يمكنهم فتح', np_until: 'حتى',
      part_input: 'المخططات التي ترفعها',
      part_boq: 'جدول الكميات لكل إصدار معتمد',
      part_drawings: 'المخططات بعد الحصر لكل إصدار معتمد',
      part_zip: 'كل ملفات كل إصدار معتمد',
      np_project_h: 'المشروع',
      f_project: 'اسم المشروع', f_client: 'العميل أو الاستشاري', f_due: 'مطلوب بتاريخ', optional: 'اختياري',
      f_date: 'التاريخ', f_date_hint: 'يُملأ بتاريخ اليوم، فغيّره إلى تاريخ الطلب إن اختلف. ويحفظ الموقع الوقت الفعلي أيضاً.',
      np_files_h: 'المخططات والمستندات',
      zip_advice_h: 'أرسل المخططات في ملف ZIP واحد',
      zip_advice: 'ضع المجموعة كاملة في ملف ZIP واحد وارفعها دفعة واحدة. فحين تأتي المخططات أجزاءً (الجزء A والجزء B وهكذا) تشترك في مناطق، لا يمكن للحصر الفصل بين تلك المناطق إلا إذا رأى الأجزاء كلها معاً، والأجزاء المرسلة منفصلة قد تُحصر مرتين.',
      zip_warn: 'أضفت {n} ملفات مخططات. إن كانت أجزاءً من مجموعة واحدة فاضغطها معاً في ملف ZIP أولاً حتى لا تُحصر المناطق المشتركة مرتين.',
      drop_main: 'أفلت المخططات هنا',
      drop_sub: 'ZIP أو PDF أو DWG أو DXF أو Excel، أو {pick}',
      drop_pick: 'اختر الملفات',
      docs_h: 'كراسة الطلب والمواصفات والمستندات الأخرى',
      docs_hint: 'اختياري. يستخدمها فريق الحصر لاختيار مواصفات المنتجات، كدقة الكاميرا أو فئة الكابل. PDF أو Word أو Excel أو CSV أو نص أو PowerPoint أو ZIP.',
      docs_pick: 'إضافة مستندات',
      np_legend: 'هل تتضمن مجموعة المخططات مفتاح الرموز؟',
      np_legend_yes: 'نعم', np_legend_no: 'لا', np_legend_unsure: 'لست متأكداً',
      np_legend_note_no: 'يمضي الحصر حسب الرمز، وتأتي أسماء الأجهزة حين يصل مفتاح الرموز، فأرسله متى توفر لديك.',
      np_legend_note_unsure: 'يبحث فريق الحصر عنه أولاً، وإن لم يجده مضى الحصر حسب الرمز وطلبه منك.',
      np_rfp: 'هل توجد كراسة طلب أو مواصفات لهذا المشروع؟',
      np_rfp_yes: 'نعم', np_rfp_no: 'لا',
      np_rfp_add: 'أضفها أدناه ليختار فريق الحصر المنتجات منها.',
      remove: 'إزالة', remove_file: 'إزالة {name}',
      np_scope_h: 'النطاق والمواصفات والمنتجات',
      f_scope: 'الأنظمة ضمن النطاق',
      specs_summary: 'مواصفات العميل، إن وُجدت',
      specs_hint: 'اترك الخانة فارغة لتُستخدم القيمة الافتراضية للشركة الظاهرة بالرمادي.',
      as_drawn: 'حسب المخطط',
      pr_h: 'المنتجات المفضلة',
      pr_hint: 'البنود المتروكة على «يُحدَّد من كراسة الطلب والمواصفات» يختارها فريق الحصر من المستندات التي أرسلتها. وتظهر المنتجات التي تفضلها الشركة أولاً.',
      pr_decide: 'يُحدَّد من كراسة الطلب والمواصفات', pr_any_model: 'أي طراز', pr_preferred: 'مفضَّل',
      pr_empty: 'لا يوجد منها شيء في قائمة الشركة بعد.', pr_tick_scope: 'اختر نظاماً في الأعلى لتحديد منتجاته.',
      pr_maker: 'الصانع', pr_model: 'الطراز',
      f_notes: 'ملاحظات للحصر',
      f_notes_hint: 'مثال: الطابقان الأرضي والأول فقط، أو المراجعة المعتمدة، أو قائمة غرف الصوتيات والمرئيات.',
      send_btn: 'إرسال للحصر',
      before_next: 'قبل المتابعة:',
      p_files: 'أضف المخططات.',
      p_legend: 'حدّد هل تتضمن مجموعة المخططات مفتاح الرموز.',
      p_rfp: 'حدّد هل توجد كراسة طلب أو مواصفات.',
      p_type: 'هذه الملفات من نوع لا يقبله الموقع: {list}',
      p_project: 'اكتب اسم المشروع.',
      p_date: 'أدخل تاريخاً لا يبعد أكثر من سنة عن اليوم.',
      p_scope: 'اختر نظاماً واحداً على الأقل.',
      p_team: 'يجب أن تنتهي عناوين المشاركين بـ {d}: {list}.',
      p_email: 'هذا ليس عنوان بريد: {list}.',
      p_outside_company: '{list} من الشركة، فأضفه مشاركاً بدلاً من ذلك.',
      p_outside_parts: 'اختر ما يمكن أن يفتحه {email}.',
      p_until: 'اختر تاريخ انتهاء لـ {email} خلال {max}.',
      uploading: 'جارٍ رفع {a} من {b}',
      sent_ok: 'تم الإرسال. المشروع {link} في قائمة الانتظار، وسيصلك بريد إلكتروني عند جاهزية V1.',
      sent_shares: 'أُرسلت الدعوات إلى {list}.',
      sent_share_failed: 'أُرسل المشروع، لكن المشاركة مع {email} لم تنجح: {why} شارك مرة أخرى من صفحة المشروع.',
      sent_say: 'أُرسل للحصر',

      st_received: 'مستلم', st_counting: 'قيد الحصر', st_questions: 'أسئلة بانتظارك', st_checking: 'قيد المراجعة',
      st_ready: 'V{n} جاهز', st_ready_by: 'V{n} جاهز، أكّد قبل {date}', st_confirmed: 'مؤكَّد، تُحذف الملفات {date}',
      tr_received: 'الاستلام', tr_counting: 'الحصر', tr_checking: 'المراجعة', tr_ready: 'الجاهزية', tr_confirmed: 'التأكيد', tr_deleted: 'حذف الملفات',
      tr_flag: 'بانتظار إجاباتك', tr_label: 'مراحل المشروع',

      all_projects: 'كل المشاريع',
      tb_label: 'بيانات المشروع', tb_no: 'رقم المشروع', tb_client: 'العميل أو الاستشاري', tb_sent_by: 'بدأه',
      tb_date: 'تاريخ المشروع', tb_recorded: 'أُرسل', tb_due: 'مطلوب بتاريخ', tb_scope: 'نطاق العمل', tb_team: 'المشاركون',
      tb_specs: 'مواصفات العميل', tb_products: 'المنتجات المفضلة', tb_notes: 'ملاحظات',
      tb_files: 'المخططات المرسلة', tb_docs: 'المستندات المرسلة', tb_status: 'الحالة', none: 'لا يوجد', company_defaults: 'القيم الافتراضية للشركة',
      decide_rfp: 'تُحدَّد من كراسة الطلب والمواصفات',
      tb_legend: 'مفتاح الرموز في المجموعة', tb_legend_yes: 'نعم', tb_legend_unsure: 'غير متأكد',
      tb_legend_no: 'لا. يُحصر حسب الرمز حتى يصل مفتاح الرموز.',
      tb_rfp: 'كراسة الطلب أو المواصفات', tb_rfp_yes: 'نعم', tb_rfp_no: 'لا',
      q_line: 'رقم {place} من {of} في دور الحصر. الموعد المتوقع نحو {date}.',
      q_estimate: 'هذا تقدير، على أساس نحو {days} لكل مشروع، من الأحد إلى الخميس.',

      versions: 'الإصدارات', v_col: 'الإصدار', v_issued: 'تاريخ الإصدار', v_files: 'الملفات', v_note: 'ملاحظة',
      v_view: 'عرض', v_zip: 'تنزيل الكل', v_lines: '{n} بنداً في جدول الكميات', v_pages: '{n} صفحة',
      v_checking: 'الإصدار V1 قيد المراجعة، وسيصلك بريد إلكتروني عند اعتماده.',
      v_none: 'لم يصدر شيء بعد. يظهر V1 هنا مع جدول الكميات والمخططات بعد الحصر وملاحظات الحصر.',
      v_caution: 'الأعداد مسودة عمل وغير مضمونة. راجعها مقابل المخططات قبل التسعير.',
      downloading: 'جارٍ تنزيل {name}: {a} من {b}',

      q_title: 'أسئلة من الحصر', q_done: 'تمت الإجابة عن الأسئلة',
      q_hint: 'يستمر الحصر بعد الإجابة عن هذه الأسئلة، ويمكن لأي مشارك في المشروع الإجابة.',
      q_answered: 'الإجابة:', q_answer: 'الإجابة', q_send: 'إرسال الإجابات',
      q_empty: 'اكتب إجابة واحدة على الأقل قبل الإرسال.', q_say: 'أُرسلت الإجابات',
      f_date_given: 'التاريخ', f_date_given_hint: 'يُملأ بتاريخ اليوم، ويسجّل الموقع الوقت الفعلي أيضاً.',
      date_given: 'التاريخ المدخل {date}',

      r_title: 'تأكيد الاستلام',
      r_body: 'بعد مراجعة V{n} والتأكد من صحته، أكّد الاستلام هنا. بعد {days} تُحذف المخططات وكل ملفات المشروع نهائياً، ولا يبقى إلا اسم المشروع وملخص الحصر.',
      r_btn: 'تم الاستلام، كل شيء سليم',
      r_confirm: 'هل تؤكد استلام V{n} وصحته؟\n\nستُحذف كل ملفات المشروع، ومنها المخططات، نهائياً بعد {days}. نزّل ما تحتاجه أولاً.',
      r_say: 'تم التأكيد',
      r_clock: 'إن لم يؤكد أحد الاستلام فستُحذف المخططات وكل ملفات المشروع في {date}، بعد {days} من اعتماد V{n} (المتبقي {left}). الإبلاغ عن ملاحظة يوقف العدّ حتى صدور الإصدار التالي.',
      d_title: 'تم التأكيد',
      d_body: 'تم التأكيد في {a}. تُحذف الملفات في {b}، {when}. نزّل ما تحتاجه قبل ذلك.',
      d_tomorrow: 'أي غداً', d_in: 'أي بعد {days}',
      d_keep: 'حدّد أحد المراجعين هذا المشروع للاحتفاظ به للاختبار، لذا تبقى مخططاته بعد ذلك التاريخ.',

      i_title: 'الإبلاغ عن ملاحظة', i_what: 'ما الخطأ أو الناقص؟',
      i_hint: 'اذكر رقم اللوحة والبند إن أمكن. يصلك التصحيح في الإصدار التالي.',
      i_attach: 'أرفق مخططاً عليه ملاحظات أو تعليقات العميل',
      i_send: 'إرسال الملاحظة', i_empty: 'اكتب الملاحظة قبل الإرسال.', i_say: 'أُرسلت الملاحظة',
      i_list: 'الملاحظات المرسلة',

      team_h: 'المشاركون', team_edit: 'تعديل المشاركين', team_save: 'حفظ المشاركين', team_saved: 'حُفظ المشاركون',
      team_only_owner: 'لا يعدّل المشاركين إلا {email} أو مدير قسمه أو مدير تنفيذي أو أحد المراجعين.',

      sh_h: 'المشاركة خارج الشركة',
      sh_intro: 'امنح مستقلاً أو شركة شريكة وصولاً إلى جزء من هذا المشروع. لا يرون إلا ما تختاره حتى التاريخ الذي تحدده، ويسجّلون الدخول برمز يُرسل إلى بريدهم.',
      sh_email: 'بريدهم', sh_what: 'ما يمكنهم فتحه', sh_which: 'أي إصدار',
      sh_follow: 'آخر إصدار معتمد دائماً', sh_only: 'V{n} فقط',
      sh_input: 'المخططات الأصلية', sh_boq: 'جدول الكميات', sh_drawings: 'المخططات بعد الحصر', sh_zip: 'كل ملفات الإصدار (ZIP)',
      sh_until: 'حتى', sh_note: 'ملاحظة لهم', sh_btn: 'مشاركة',
      sh_none: 'لا توجد مشاركة خارج الشركة.',
      sh_end: 'إنهاء المشاركة', sh_end_q: 'هل تريد إنهاء وصول {email} الآن؟',
      sh_state_on: 'حتى {date}', sh_state_ended: 'انتهت {date}', sh_state_ran_out: 'انقضت مدتها {date}',
      sh_made: 'تمت المشاركة مع {email}، ووصلهم بريد فيه الرابط.', sh_ended: 'انتهت المشاركة',
      sh_accepted: 'تعهّد بسرية الملفات في {date}', sh_not_accepted: 'لم يوافق على تعهد السرية بعد',
      sh_parts_follow: 'كل إصدار معتمد', sh_parts_v: 'V{n}',
      sh_no_version: 'لم يُعتمد أي إصدار بعد، لذا لا يمكن الآن إلا مشاركة المخططات الأصلية، أو آخر إصدار عند صدوره.',

      ax_h: 'من فتح الملفات', ax_btn: 'اعرض من فتح الملفات',
      ax_none: 'لم يفتح أحد الملفات أو ينزّلها بعد.',
      ax: {
        'download': 'نزّل', 'guest download': 'نزّل (من خارج الشركة)', 'shared': 'شارك',
        'share ended': 'أنهى مشاركة', 'project sent': 'أرسل المشروع', 'files deleted': 'حُذفت الملفات',
        'collaborators changed': 'عدّل المشاركين',
        'confidentiality accepted': 'تعهّد بسرية الملفات (من خارج الشركة)',
        'position access': '(بحكم منصبه)'
      },
      ax_pos: {
        getJob: 'فتح المشروع', viewVersion: 'فتح إصدارًا', readFile: 'فتح ملفًا أو نزّله',
        jobAccess: 'اطّلع على من فتح الملفات', answerQuestions: 'أجاب عن الأسئلة',
        reportIssue: 'أبلغ عن مشكلة', submitIssue: 'أبلغ عن مشكلة', startUpload: 'أضاف ملفات',
        confirmReceipt: 'أكّد الاستلام', setTeam: 'عدّل المشاركين',
        createShare: 'شارك خارج الشركة', revokeShare: 'أنهى مشاركة'
      },

      // الموظفون، للمعتمِدين
      pp_title: 'الموظفون',
      pp_intro: 'كل من سجّل الدخول إلى الموقع. لا يُحتسب المنصب إلا بعد اعتماده، وعندها يصل أصحاب مناصب المستوى 3 إلى كل مشاريع قسمهم، وأصحاب المستوى 4 إلى كل مشاريع الشركة. أما منصبك أنت فيقرّره معتمِد آخر.',
      pp_show: 'اعرض', pp_f_pending: 'بانتظار الاعتماد', pp_f_all: 'الجميع', pp_count: '{n} من {total}',
      pp_col_person: 'الشخص', pp_col_dept: 'القسم', pp_col_asked: 'المطلوب', pp_col_approved: 'المنصب المعتمد',
      pp_col_status: 'الحالة', pp_col_seen: 'آخر دخول', pp_col_do: 'الإجراءات',
      pp_st_pending: 'بانتظار الاعتماد', pp_st_approved: 'معتمد', pp_st_none: 'بلا منصب', pp_st_blocked: 'محظور',
      pp_none: 'لم يسجّل أحد الدخول بعد.', pp_none_waiting: 'لا طلبات بانتظار الاعتماد.',
      pp_old_title: 'المسمى الوظيفي السابق: {title}', pp_was_dept: 'معتمد في {dept}',
      pp_last_no: 'لم يُعتمد في المرة السابقة: {why}', pp_by: '{by}، {date}', pp_never: 'لم يسجّل الدخول',
      pp_self: 'يقرّر منصبك معتمِد آخر.',
      pp_approve: 'اعتماد', pp_set: 'تعيين منصب آخر', pp_set_btn: 'اعتماد هذا المنصب',
      pp_set_hint: 'يبقى في {dept}، ويُعتمد المنصب الذي تختاره فورًا.',
      pp_reject: 'رفض', pp_reject_btn: 'رفض الطلب', pp_reason: 'سبب الرفض، ويصله بالبريد الإلكتروني',
      pp_reason_need: 'اكتب السبب قبل الرفض.',
      pp_block: 'حظر', pp_unblock: 'إلغاء الحظر',
      pp_block_q: 'حظر {name}؟ سيُخرج من الموقع ولن يستطيع الدخول حتى يُلغى الحظر.',
      pp_unblock_q: 'إلغاء حظر {name}؟ سيتمكن من الدخول مرة أخرى.',
      pp_approved_say: 'اعتُمد منصب {name}', pp_rejected_say: 'رُفض طلب {name}',
      pp_blocked_say: 'حُظر {name}', pp_unblocked_say: 'أُلغي حظر {name}',

      rv_title: 'المراجع',
      rv_wait: 'الإصدار V{n} بانتظار مراجعتك، ولا يراه الفريق إلا بعد اعتماده.',
      rv_release: 'اعتماد V{n} وإرساله للفريق', rv_change: 'ما المطلوب تعديله', rv_back: 'إعادة للتعديل',
      rv_back_empty: 'اذكر المطلوب تعديله قبل الإعادة.',
      rv_keep: 'الاحتفاظ بالمخططات لاختبار أداة الحصر بعد حذف المشروع',
      rv_released: 'تم الاعتماد', rv_sent_back: 'أُعيد للتعديل', rv_view: 'افتح V{n} لمراجعته',

      activity: 'سجل النشاط',
      a_sent: 'أرسله {by} للحصر', a_counting: 'بدأ الحصر', a_questions: 'أسئلة للفريق ({n})',
      a_ready: 'الإصدار V{v} جاهز للمراجعة', a_released: 'اعتُمد V{v} وأُرسل للفريق', a_issue: 'أبلغ {by} عن ملاحظة',
      a_confirmed: 'أكّده {by}', a_answers: 'أرسل {by} الإجابات', a_sentback: 'أُعيد للتعديل: {note}',
      a_keep: 'حُدّد للاحتفاظ به للاختبار', a_unkeep: 'أُلغي الاحتفاظ به للاختبار',
      a_shared: 'شاركه {by} مع {to}', a_unshared: 'أنهى {by} المشاركة مع {to}', a_team: 'عدّل {by} المشاركين',

      vw_title: 'V{n}', vw_back: 'العودة إلى المشروع', vw_boq: 'جدول الكميات', vw_drawings: 'المخططات بعد الحصر', vw_files: 'الملفات',
      vw_filter: 'تصفية الصفوف', vw_rows: '{n} صفاً', vw_sheet: 'الورقة',
      vw_page: 'الصفحة {i} من {n}', vw_prev: 'السابقة', vw_next: 'التالية', vw_fit: 'ملاءمة', vw_zoom_in: 'تكبير', vw_zoom_out: 'تصغير',
      vw_no_boq: 'لا يتضمن هذا الإصدار جدول كميات للعرض هنا. نزّل الملف من قائمة الملفات.',
      vw_no_pages: 'لا يتضمن هذا الإصدار صوراً للصفحات. نزّل المخططات من قائمة الملفات.',
      vw_loading_page: 'جارٍ تحميل الصفحة',

      pd_title: 'المنتجات',
      pd_intro: 'قائمة منتجات الشركة. عندما يبدأ أحد مشروعاً تُعرض عليه الأنواع والطرازات الواردة هنا كمنتجات مفضلة، وتأتي المفضلة منها أولاً.',
      pd_search: 'ابحث بالصانع أو الطراز أو الاسم أو الفئة', pd_system: 'النظام', pd_all: 'كل الأنظمة',
      pd_count: '{n} من {total} منتجاً', pd_more: 'يظهر أول {n}. ضيّق البحث لترى البقية.',
      pd_none: 'القائمة فارغة.',
      pd_col_system: 'النظام', pd_col_category: 'الفئة', pd_col_maker: 'الصانع', pd_col_model: 'الطراز أو رقم القطعة',
      pd_col_name: 'الاسم', pd_col_notes: 'ملاحظات', pd_col_pref: 'مفضَّل',
      pd_add_h: 'إضافة منتج', pd_edit_h: 'تعديل منتج', pd_save: 'حفظ المنتج', pd_saved: 'حُفظ المنتج',
      pd_edit: 'تعديل', pd_delete: 'حذف', pd_delete_q: 'هل تريد حذف {name} من القائمة؟', pd_deleted: 'حُذف المنتج',
      pd_pref_yes: 'مفضَّل', pd_cancel: 'إلغاء',
      pd_import_h: 'إضافة عدة منتجات دفعة واحدة',
      pd_import_steps: [
        'نزّل النموذج، أو استخدم جدولك الخاص بأسماء الأعمدة نفسها في الصف الأول.',
        'منتج واحد في كل صف. يجب أن يكون النظام أحد أنظمة هذا الموقع، والصانع والطراز مطلوبان. اكتب yes تحت Preferred للمنتجات التي تفضلها الشركة.',
        'اختر الملف أدناه، أو انسخ الصفوف من Excel (مع أسماء الأعمدة) والصقها في المربع.',
        'راجع المعاينة ثم استورد. المنتج الموجود في القائمة بالصانع والطراز نفسيهما يُحدَّث ولا يُضاف مرتين.'
      ],
      pd_systems_are: 'يقبل عمود System أحد هذه الأسماء:',
      pd_template: 'تنزيل النموذج', pd_file: 'ملف Excel أو CSV', pd_paste: 'أو الصق صفوفاً منسوخة من Excel',
      pd_read: 'اقرأ الصفوف الملصقة',
      pd_preview: 'قُرئ {n} صفاً: {ok} جاهزة، و{bad} فيها مشكلات.',
      pd_mode: 'طريقة الاستيراد', pd_mode_add: 'إضافة إلى القائمة وتحديث المطابق', pd_mode_replace: 'استبدال القائمة كاملة',
      pd_replace_q: 'هل تريد استبدال القائمة كاملة ({n} منتجاً) بهذه المنتجات ({m})؟',
      pd_import_btn: 'استيراد {n} منتجاً', pd_importing: 'جارٍ استيراد {a} من {b}',
      pd_imported: 'أُضيف {added}، وحُدّث {updated}، وتُخطّي {skipped}.',
      pd_row: 'الصف {row}: {why}', pd_more_problems: 'و{n} غيرها',
      pd_editors: 'لا يعدّل القائمة إلا المراجعون. اطلب من أحدهم إضافة المنتجات.',
      pd_bad_file: 'تعذّرت قراءة هذا الملف. احفظه بصيغة xlsx أو csv وحاول مرة أخرى.',
      pd_no_rows: 'لم يُعثر على صفوف منتجات. يجب أن يحتوي الصف الأول على أسماء الأعمدة.',
      pd_missing_cols: 'يجب أن يحتوي الجدول على هذه الأعمدة: {list}.',
      p_system: 'النظام ليس من أنظمة هذا الموقع', p_maker: 'الصانع غير مذكور', p_model: 'الطراز أو رقم القطعة غير مذكور',
      p_long: 'إحدى القيم أطول من اللازم', p_duplicate: 'هذا الصانع والطراز موجودان في القائمة', p_twice: 'الصانع والطراز نفسهما في صف سابق', p_full: 'القائمة ممتلئة',
      p_bad: 'تعذّرت قراءة الصف',
      p_repeated: 'الاسم كلمة واحدة مكررة',
      pd_odd: 'في {n} من الصفوف اسم هو كلمة واحدة مكررة. ستُستورد، لكن صحّحها في قائمة الشركة:',
      pd_odd_done: 'في {n} من الصفوف المستوردة اسم هو كلمة واحدة مكررة. صحّحها في قائمة الشركة:',

      check_title: 'للمراجعة', check_hint: 'تنتظر الإصدارات هنا حتى يعتمدها أحد المراجعين ويرسلها للفريق.',
      check_none: 'لا يوجد ما ينتظر المراجعة.',
      rec_title: 'السجلات',
      rec_hint: 'مشاريع حُذفت ملفاتها بعد تأكيد الاستلام أو لعدم تأكيده. لا يبقى منها إلا اسم المشروع والتواريخ وملخص الحصر.',
      rec_read: 'عرض', rec_none: 'لا توجد سجلات بعد.', rec_unconfirmed: 'لم يؤكَّد',
      acc_h: 'سجل الدقة',
      acc_intro: 'لكل مشروع مؤكَّد فيه معاينة لجدول الكميات، تُقارن بنود V1 بالإصدار الذي أُكّد. يُعد البند متغيّراً إن تغيّرت كميته أو أُضيف أو حُذف. والمشروع الذي يشمل عدة أنظمة يُحسب لكل منها.',
      acc_none: 'لا يوجد مشروع مؤكَّد فيه معاينة لجدول الكميات بعد، لذا لا يوجد رقم. يبدأ السجل مع أول مشروع.',
      acc_note: 'هذا وصف لمشاريع سابقة، وليس وعداً للمشروع التالي، ولا يعرضه الموقع إلا للمراجعين.',
      acc_system: 'النظام', acc_projects: 'المشاريع', acc_lines: 'بنود V1', acc_changed: 'البنود المتغيرة', acc_kept: 'بنود V1 التي لم تتغير', acc_all: 'كل الأنظمة',

      e_not_found: 'هذا المشروع غير موجود أو لست ضمنه.',
      e_reviewer: 'هذا الإجراء متاح للمراجعين فقط.',
      e_approver: 'هذا الإجراء متاح للمعتمِدين فقط.',
      e_own_position: 'يقرّر منصبك وصلاحياتك معتمِد آخر.',
      e_no_person: 'لم يسجّل هذا الشخص الدخول إلى الموقع.',
      e_person_moved: 'تغيّر هذا الطلب منذ فتحت الصفحة. أعد تحميلها.',
      e_server: 'لم يستجب الخادم ({s}). حاول مرة أخرى بعد دقيقة.',
      e_refused: 'رُفض الطلب.',
      e_upload: 'توقف رفع {name} ({s}).',
      e_download: 'تعذّر التنزيل ({s}).',
      e_signed_out: 'انتهت صلاحية تسجيل الدخول. سجّل الدخول مرة أخرى للمتابعة.',
      e_bad_request: 'الطلب ناقص. أعد تحميل الصفحة وحاول مرة أخرى.',
      e_busy: 'الموقع مشغول. حاول مرة أخرى بعد دقيقة.',
      e_state: 'تغيّرت حالة هذا المشروع منذ فتحته. أعد تحميل الصفحة.',
      e_upload_missing: 'لم يكتمل رفع بعض الملفات: {names}. أرسلها مرة أخرى.',
      e_details: 'أكمل بياناتك أولاً.',
      e_failed: 'حدث خطأ في الخادم. حاول مرة أخرى، وأبلغ مسؤول الموقع إن تكرر ذلك.',
      e_use_google: 'تسجّل حسابات الشركة الدخول عبر Google من الصفحة الرئيسية.',
      e_use_team: 'هذا العنوان من الشركة، فأضفه مشاركاً بدلاً من ذلك.',
      e_code_wrong: 'الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.',
      e_code_locked: 'محاولات خاطئة كثيرة. اطلب رمزاً جديداً.',
      e_too_many: 'طلبت رموزاً كثيرة. انتظر ساعة ثم حاول مرة أخرى.',
      e_product: 'لم يُحفظ المنتج: {why}.',
      e_accept_first: 'وافق على الحفاظ على سرية الملفات قبل فتحها.',

      scope: {
        'Data and voice': 'البيانات والصوت', 'Wi-Fi': 'الشبكة اللاسلكية (Wi-Fi)', 'CCTV': 'كاميرات المراقبة (CCTV)',
        'Access control': 'التحكم في الدخول', 'Intercom': 'الإنتركم', 'Public address': 'النداء العام',
        'Nurse call': 'نداء التمريض', 'AV': 'الصوتيات والمرئيات (AV)', 'Fire alarm': 'إنذار الحريق',
        'Parking guidance': 'توجيه المواقف'
      },
      spec: {
        cableRun: 'متوسط طول الكابل', cableBox: 'طول صندوق الكابل', panelPorts: 'سعة لوحة التوصيل', sparePorts: 'منافذ احتياطية في المبدّلات',
        recordDays: 'مدة تسجيل الكاميرات', recordHours: 'ساعات التسجيل يومياً', displaySize: 'شاشة قاعة الاجتماعات', speakerSpacing: 'المسافة بين سماعات السقف'
      },
      unit: { m: 'م', ports: 'منفذ', days: 'يوم', hours: 'ساعة', '%': '%', in: 'بوصة' },
      slot: {
        utp: 'كابل UTP', fibre: 'كابل الألياف الضوئية', outlet: 'المخارج والمقابس', panel: 'لوحات التوصيل', cabinet: 'الخزائن', switch: 'المبدّلات',
        ap: 'نقاط الوصول', wlc: 'وحدة التحكم اللاسلكية',
        ipcam: 'كاميرات IP', nvr: 'أجهزة التسجيل (NVR)', vms: 'برنامج إدارة الفيديو', disk: 'أقراص التسجيل',
        acs: 'وحدات التحكم بالأبواب', reader: 'قارئات البطاقات', lock: 'الأقفال',
        intercom: 'الإنتركم', pa: 'النداء العام', nursecall: 'نداء التمريض', fire: 'إنذار الحريق', parking: 'توجيه المواقف',
        'av-display': 'الشاشات وجدران الفيديو', 'av-projector': 'أجهزة العرض', 'av-switch': 'المبدّلات وأنظمة العرض',
        'av-extend': 'الموسّعات', 'av-control': 'التحكم وشاشات اللمس', 'av-dsp': 'معالجات الصوت (DSP)',
        'av-amp': 'المضخمات', 'av-speaker': 'السماعات', 'av-mic': 'الميكروفونات', 'av-vc': 'مؤتمرات الفيديو والكاميرات',
        'av-share': 'العرض اللاسلكي', 'av-cubby': 'صناديق الطاولات', 'av-booking': 'لوحات حجز القاعات', 'av-signage': 'مشغّلات اللوحات الرقمية'
      },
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

  function workDays(n) {
    if (lang === 'en') return n === 1 ? '1 working day' : n + ' working days';
    if (n === 1) return 'يوم عمل واحد';
    if (n === 2) return 'يومي عمل';
    if (n >= 3 && n <= 10) return n + ' أيام عمل';
    return n + ' يوم عمل';
  }

  const pick = (group, k) => (S[lang][group] && S[lang][group][k]) || S.en[group][k] || k;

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
    scope: (v) => pick('scope', v),
    spec: (k) => pick('spec', k),
    unit: (u) => pick('unit', u),
    dept: (d) => pick('dept', d),
    slot: (k) => pick('slot', k),
    ax: (k) => pick('ax', k),
    axPos: (k) => pick('ax_pos', k),
    days,
    workDays,
    locale() { return lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB'; }
  };
})();
