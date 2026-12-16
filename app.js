(function(){
'use strict';
var CFG = window.HAMSA_CONFIG || {};
var app = document.getElementById('app');
var q = function(s, r){ return (r||document).querySelector(s); };
var lang = localStorage.getItem('hamsa.lang') || 'ar';
var L = function(a,b){ return lang === 'ar' ? a : b; };

var BASE = (function(){
  try { return new URL('.', document.baseURI).pathname; } catch(e){ return '/'; }
})();
function norm(p){
  if(!p) p = '/';
  if(p.charAt(0) !== '/') p = '/' + p;
  p = p.replace(/\/\.$/, '/').replace(/\/{2,}/g, '/');
  if(p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}
function href(p){ return BASE.replace(/\/$/, '') + norm(p); }
var tok = {
  get: function(){ return localStorage.getItem('hamsa.token'); },
  set: function(v){ v ? localStorage.setItem('hamsa.token', v) : localStorage.removeItem('hamsa.token'); }
};
var snd = {
  get: function(){ return localStorage.getItem('hamsa.sender'); },
  set: function(v){ if(v) localStorage.setItem('hamsa.sender', v); }
};

function api(fn, args){
  return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
    method:'POST',
    headers:{'apikey':CFG.key,'Authorization':'Bearer '+CFG.key,'Content-Type':'application/json'},
    body: JSON.stringify(args || {})
  }).then(function(r){
    if(!r.ok) return r.text().then(function(t){ throw new Error('http ' + r.status + ' ' + t); });
    return r.json();
  });
}
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function toast(msg){
  var el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(function(){ el.classList.remove('show'); }, 3200);
}
function go(path, replace){
  var u = href(path);
  if(replace) history.replaceState({}, '', u); else history.pushState({}, '', u);
  render(); window.scrollTo({top:0, behavior:'instant'});
}
function avatar(handle, display){
  var h = 0; var s = String(handle || 'x');
  for(var i=0;i<s.length;i++){ h = (h*31 + s.charCodeAt(i)) % 360; }
  var c1 = 'hsl(' + h + ',46%,72%)', c2 = 'hsl(' + ((h+48)%360) + ',42%,60%)';
  var letter = String(display || handle || '؟').trim().charAt(0) || '؟';
  return '<div class="avatar" style="background:linear-gradient(140deg,' + c1 + ',' + c2 + ')">' + esc(letter) + '</div>';
}
function fmtMonth(iso){
  try{
    var d = new Date(iso);
    if(isNaN(d)) return iso;
    return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {month:'long', year:'numeric'});
  }catch(e){ return iso; }
}
function timeAgo(iso){
  var d = new Date(iso).getTime(), n = Date.now(), m = Math.floor((n-d)/60000);
  if(m < 1) return L('دلوقتي','now');
  if(m < 60) return L('من ' + m + ' دقيقة','' + m + 'm ago');
  var h = Math.floor(m/60);
  if(h < 24) return L('من ' + h + ' ساعة','' + h + 'h ago');
  var dd = Math.floor(h/24);
  if(dd < 30) return L('من ' + dd + ' يوم','' + dd + 'd ago');
  return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {day:'numeric', month:'short'});
}
function setChrome(){
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  q('#langToggle').textContent = lang === 'ar' ? 'EN' : 'ع';
  var nj = q('#navJoin'), nm = q('#navMe'), fa = q('#footAbout'), fn = q('#footNote');
  nj.textContent = L('اعمل حساب','Sign up');
  nm.textContent = L('حسابي','My account');
  nm.hidden = !tok.get();
  nj.hidden = !!tok.get();
  fa.textContent = L('الحدود والخ خصوصية','Limits & privacy');
  fn.textContent = L('من غير إعلانات ومن غير تتبّع.','No ads, no tracking.');
}

/* ---------- modal ---------- */
function modal(title, bodyHtml, actions){
  var m = document.getElementById('modal');
  q('#modalTitle').textContent = title;
  q('#modalBody').innerHTML = bodyHtml;
  var box = q('#modalActions'); box.innerHTML = '';
  (actions||[]).forEach(function(a){
    var b = document.createElement('button');
    b.className = 'btn ' + (a.cls || 'ghost'); b.textContent = a.label;
    b.onclick = function(){ if(a.onClick) a.onClick(); };
    box.appendChild(b);
  });
  m.hidden = false;
  m.onclick = function(e){ if(e.target === m) closeModal(); };
}
function closeModal(){ document.getElementById('modal').hidden = true; }
document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeModal(); });

/* ---------- views ---------- */
function viewHome(){
  return '' +
  '<section class="view hero">' +
    '<h1>' + L('رسالة من حد <span class="hl">متعرفهوش</span>، على لينك باسمك.','A message from <span class="hl">someone you don\'t know</span>, on a link with your name.') + '</h1>' +
    '<p class="lead">' + L('اعمل حسابك، ويطلعلك لينك. أي حد معاه اللينك يفتح صفحتك ويبعتلك رسالة من غير اسم — وأنت تقراها ومتعرفش مين بعتها.','Make an account and you get a link. Anyone with it can open your page and send you a message with no name. You read it, and never learn who sent it.') + '</p>' +
    '<div class="cta-row">' +
      '<a class="btn primary" href="join" data-link>' + L('اعمل حسابك','Create your account') + '</a>' +
      '<button class="btn ghost" id="openSend">' + L('عندي لينك','I have a link') + '</button>' +
    '</div>' +
    '<div class="steps">' +
      step('١','1', L('حسابك بيبقى صفحة','Your account becomes a page'), L('اسم يظهر، إيميل وكلمة سر. مفيش رقم تليفون ومفيش أي حاجة تانية.','A display name, an email and a password. No phone number, nothing else.')) +
      step('٢','2', L('شارك اللينك','Share the link'), L('لينك زي /u/اسمك. اللي معاه اللينك بس هو اللي يقدر يبعتلك.','A link like /u/yourname. Only people who have it can write to you.')) +
      step('٣','3', L('اقرا من غير أسماء','Read without names'), L('الرسايل توصلك في صندوقك من غير اسم، ومفيش رد ومفيش طريقة تعرف مين بعت.','Messages land in your inbox with no name. No replies, no way to find out who sent one.')) +
    '</div>' +
  '</section>';
}
function step(ar, en, title, body){
  return '<div class="step"><div class="n">' + (lang==='ar'?ar:en) + '</div><div><h3>' + title + '</h3><p>' + body + '</p></div></div>';
}

function viewJoin(mode){
  var signup = mode !== 'login';
  return '<section class="view"><div class="form-col">' +
    '<h2 class="title">' + (signup ? L('اعمل حسابك','Create your account') : L('ادخل على حسابك','Sign in')) + '</h2>' +
    '<p class="sub">' + (signup ? L('دقيقة واحدة. بعدها يطلعلك لينك صفحتك.','One minute. Then you get your page link.') : L('بالإيميل أو باسم المستخدم.','With your email or your handle.')) + '</p>' +
    '<div class="card">' +
      '<form id="authForm" novalidate>' +
        (signup ?
          '<div class="field"><label>' + L('اسم المستخدم (اللينك)','Your handle (the link)') + '</label>' +
          '<div class="handle-wrap"><span class="at">/u/</span><input name="handle" autocomplete="username" placeholder="nour" maxlength="20" required></div>' +
          '<div class="hint">' + L('حروف إنجليزي صغيرة وأرقام و _ بس. ٣ لـ ٢٠ حرف.','Lowercase letters, numbers and _ only. 3 to 20 characters.') + '</div></div>' +
          '<div class="field"><label>' + L('الاسم اللي هيظهر للناس','The name people see') + '</label>' +
          '<input class="input" name="display" maxlength="40" placeholder="' + L('نور','Nour') + '" required></div>' +
          '<div class="field"><label>' + L('الإيميل','Email') + '</label>' +
          '<input class="input" name="email" type="email" autocomplete="email" placeholder="you@example.com" required>' +
          '<div class="hint">' + L('بيتسجل مع حسابك وبس. مش بيظهر في صفحتك ولا في أي رسالة.','Stored with your account only. Never shown on your page or in any message.') + '</div></div>'
        :
          '<div class="field"><label>' + L('اسم المستخدم أو الإيميل','Handle or email') + '</label>' +
          '<input class="input" name="handle" autocomplete="username" required></div>'
        ) +
        '<div class="field"><label>' + L('كلمة السر','Password') + '</label>' +
        '<input class="input" name="password" type="password" autocomplete="' + (signup?'new-password':'current-password') + '" ' + (signup?'minlength="8"':'') + ' required>' +
        (signup ? '<div class="hint">' + L('٨ حروف على الأقل. مفيش استرجاع للباسورد، فاحفظها.','At least 8 characters. There is no password recovery, so keep it safe.') + '</div>' : '') +
        '</div>' +
        '<div class="hint warn" id="authErr" hidden></div>' +
        '<button class="btn primary" type="submit" style="width:100%;margin-top:6px">' + (signup ? L('اعمل الحساب','Create account') : L('ادخل','Sign in')) + '</button>' +
      '</form>' +
      '<p class="hint" style="text-align:center;margin:16px 0 0">' +
        (signup ? L('عندك حساب؟ <a href="join?login" data-link>ادخل من هنا</a>','Have an account? <a href="join?login" data-link>Sign in</a>')
                : L('مفيش حساب؟ <a href="join" data-link>اعمل واحد</a>','No account? <a href="join" data-link>Make one</a>')) +
      '</p>' +
    '</div>' +
  '</div></section>';
}
window.__hamsa_part1 = true;

function viewProfile(handle){
  return '<section class="view" id="profileView"><div class="skeleton" style="height:150px"></div></section>';
}
function paintProfile(handle, data){
  var host = document.getElementById('profileView');
  if(!data || !data.ok){
    host.innerHTML = '<div class="empty"><div class="glyph">؟</div><h3>' + L('مفيش صفحة بالاسم ده','No page with that name') + '</h3><p>' + L('اتأكد من اللينك.','Check the link.') + '</p></div>';
    return;
  }
  var p = data.profile;
  var head = '<div class="card">' +
    '<div class="profile-head">' + avatar(p.handle, p.display) +
      '<div><h2 class="p-name">' + esc(p.display) + '</h2><div class="p-handle">@' + esc(p.handle) + '</div></div>' +
    '</div>' +
    (p.bio ? '<p class="p-bio">' + esc(p.bio) + '</p>' : '') +
    '<div class="p-meta"><span>' + L('على همسة من ' + fmtMonth(p.joined), 'On hamsa since ' + fmtMonth(p.joined)) + '</span>' +
      '<span>' + L(data.count + ' همسة وصلته', data.count + ' whispers received') + '</span></div>' +
  '</div>';

  var body;
  if(!p.link_on){
    body = '<div class="card" style="text-align:center;color:var(--muted);font-size:14.5px;padding:34px 22px">' +
      L('اللينك ده مقفول دلوقتي. صاحبه مش بيستقبل رسايل.','This link is closed right now. Its owner is not receiving messages.') + '</div>';
  } else {
    body = '<div class="card form-card">' +
      (p.signed_senders ? '<div class="notice">' + L('الصفحة دي بتورّي صاحبها مين بعت. عشان تبعت، لازم تكون داخل بحسابك، واسمك هيتعرض له.', 'This page shows its owner who wrote. To send, you have to be signed in, and your name is shown to them.') + '</div>' : '') +
      '<label style="display:block;font-size:13px;color:var(--muted);margin-bottom:8px">' + L('اكتب همستك لـ ' + esc(p.display), 'Write your whisper to ' + esc(p.display)) + '</label>' +
      '<textarea class="input" id="msgBody" maxlength="280" placeholder="' + L('اكتب اللي مش قادر تقوله لحد…','Write what you cannot say out loud…') + '"></textarea>' +
      '<div class="row" style="margin-top:10px">' +
        '<div class="hint" id="msgHint">' + (p.signed_senders
          ? L('هتبعت من حسابك، و' + esc(p.display) + ' هيشوف اسمك.', 'You send from your account, and ' + esc(p.display) + ' sees your name.')
          : L('من غير اسم. ' + esc(p.display) + ' مش هيعرف مين أنت.', 'No name. ' + esc(p.display) + ' will never know it was you.')) + '</div>' +
        '<div class="counter" id="msgCount">٠ / ٢٨٠</div>' +
      '</div>' +
      '<button class="btn primary" id="sendBtn" style="width:100%;margin-top:14px">' + L('ابعت الهمسة','Send the whisper') + '</button>' +
      '<p class="hint" style="margin-top:12px;text-align:center">' + L('ممنوع فيها: أرقام تليفون، إيميلات، لينكات، أو كلام فيه إساءة أو تهديد.','Not allowed inside: phone numbers, emails, links, abuse or threats.') + '</p>' +
    '</div>';
  }
  host.innerHTML = head + body;
  if(p.link_on) wireSend(p);
}
function wireSend(p){
  var ta = q('#msgBody'), btn = q('#sendBtn'), cnt = q('#msgCount'), hint = q('#msgHint');
  function upd(){
    var n = ta.value.length;
    cnt.textContent = (lang==='ar' ? n.toLocaleString('ar-EG') : n) + ' / ' + (lang==='ar' ? '٢٨٠' : '280');
    cnt.classList.toggle('over', n > 280);
  }
  ta.addEventListener('input', upd); upd();
  btn.addEventListener('click', function(){
    var v = ta.value.trim();
    if(v.length < 2){ toast(L('اكتب حاجة الأول','Write something first')); return; }
    btn.disabled = true;
    api('send_message', {p_handle:p.handle, p_body:v, p_sender:snd.get(), p_token:tok.get()}).then(function(r){
      btn.disabled = false;
      if(r.sender) snd.set(r.sender);
      if(r.error === 'signin'){
        hint.innerHTML = L('محتاج تدخل بحسابك الأول. <a href="join?next=/u/' + p.handle + '" data-link>ادخل أو اعمل حساب</a>',
                           'You need to sign in first. <a href="join?next=/u/' + p.handle + '" data-link>Sign in or sign up</a>');
        return;
      }
      if(r.error === 'self'){ toast(L('دي صفحتك انت.','This is your own page.')); return; }
      if(r.ok){
        q('#profileView').innerHTML = '<div class="done view"><div class="glyph">همسة</div>' +
          '<h2>' + L('وصلت.','Sent.') + '</h2>' +
          '<p>' + L('همستك بقت عند ' + esc(p.display) + '. ومش هيعرف مين أنت.','Your whisper is with ' + esc(p.display) + '. They will never know it was you.') + '</p>' +
          '<a class="btn ghost" href="join" data-link>' + L('اعمل حسابك كمان','Make your own account') + '</a></div>';
        return;
      }
      toast(errMsg(r.error));
      if(r.error === 'closed' || r.error === 'none') setTimeout(function(){ go('/'); }, 1200);
    }).catch(function(e){
      btn.disabled = false; toast(L('حصلت مشكلة، جرّب تاني','Something went wrong, try again'));
      console.error(e);
    });
  });
}
function errMsg(code){
  var m = {
    email: L('شيل الإيميل من الرسالة.','Take the email out.'),
    phone: L('شيل رقم التليفون من الرسالة.','Take the phone number out.'),
    link: L('شيل اللينك من الرسالة.','Take the link out.'),
    handle: L('شيل اسم المستخدم (@) من الرسالة.','Take the @handle out.'),
    abuse: L('الرسالة فيها كلام مرفوض. جرّب تكتبها بطريقة تانية.','That message contains blocked language. Try phrasing it differently.'),
    short: L('الرسالة قصيرة أوي.','That is too short.'),
    long: L('الرسالة أطول من ٢٨٠ حرف.','That is longer than 280 characters.'),
    rate: L('بعته رسايل كتير من الشبكة دي. استنى شوية.','Too many messages from this network. Wait a bit.'),
    rate_target: L('بعته رسايل كتير للشخص ده. استنى شوية.','Too many messages to this person. Wait a bit.'),
    blocked: L('الرسالة مش هتوصل.','This message will not be delivered.'),
    taken: L('اسم المستخدم محجوز. جرّب غيره.','That handle is taken. Try another.'),
    email_taken: L('الإيميل ده متسجل قبل كده.','That email is already registered.'),
    email: L('الإيميل مش صح.','That email does not look right.'),
    handle: L('اسم المستخدم لازم ٣ لـ ٢٠ حرف إنجليزي صغير أو أرقام أو _.','Handle must be 3-20 lowercase letters, numbers or _.'),
    display: L('اكتب اسم يظهر.','Add a display name.'),
    password: L('كلمة السر ٨ حروف على الأقل.','Password needs at least 8 characters.'),
    nope: L('الاسم أو كلمة السر غلط.','Wrong handle or password.'),
    signin: L('الصفحة دي بتطلب تسجيل دخول قبل الإرسال.','This page asks you to sign in before sending.'),
    self: L('مش هتبعت لنفسك.','You cannot write to yourself.'),
    auth: L('الجلسة خلصت. ادخل تاني.','Session ended. Sign in again.'),
    bio: L('النبذة أطول من ١٤٠ حرف.','Bio is over 140 characters.')
  };
  return m[code] || L('حصلت مشكلة.','Something went wrong.');
}

function viewMe(){
  return '<section class="view" id="meView"><div class="skeleton" style="height:180px"></div></section>';
}
function linkFor(handle){ return location.origin + href('/u/' + handle); }

function paintMe(data){
  var host = document.getElementById('meView');
  var p = data.profile, st = data.stats;
  var url = linkFor(p.handle);
  host.innerHTML =
    '<div class="card">' +
      '<div class="profile-head">' + avatar(p.handle, p.display) +
        '<div style="min-width:0"><h2 class="p-name">' + esc(p.display) + '</h2><div class="p-handle">@' + esc(p.handle) + '</div></div>' +
      '</div>' +
      '<div class="share"><code>' + esc(url.replace(/^https?:\/\//,'')) + '</code><button class="btn ghost" id="copyLink">' + L('انسخ','Copy') + '</button></div>' +
      '<div class="switch"><div><p>' + L('اللينك مفتوح','Link is open') + '</p><small>' + (p.link_on ? L('أي حد معاه اللينك يقدر يبعتلك.','Anyone with the link can write to you.') : L('مقفول — محدش يقدر يبعتلك دلوقتي.','Closed. Nobody can write to you right now.')) + '</small></div>' +
        '<button class="toggle" id="linkToggle" role="switch" aria-checked="' + (p.link_on ? 'true':'false') + '" aria-label="' + L('تشغيل اللينك','Toggle link') + '"></button></div>' +
    '</div>' +
    '<div class="tabs" role="tablist">' +
      '<button class="tab" role="tab" data-tab="inbox" aria-selected="true">' + L('الهمسات','Whispers') + (st.new ? '<span class="badge">' + (lang==='ar'?st.new.toLocaleString('ar-EG'):st.new) + '</span>' : '') + '</button>' +
      '<button class="tab" role="tab" data-tab="profile" aria-selected="false">' + L('صفحتي','My page') + '</button>' +
      (p.is_operator ? '<button class="tab" role="tab" data-tab="ops" aria-selected="false">' + L('البلاغات','Reports') + '</button>' : '') +
    '</div>' +
    '<div id="tabBody"></div>';

  q('#copyLink').onclick = function(){
    var t = url;
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t); }
    else { var i = document.createElement('input'); i.value = t; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }
    toast(L('اتنسخ','Copied'));
  };
  q('#linkToggle').onclick = function(){
    var el = this, on = el.getAttribute('aria-checked') === 'true';
    el.setAttribute('aria-checked', on ? 'false' : 'true');
    api('save_profile', {p_token:tok.get(), p_display:p.display, p_bio:p.bio, p_link_on:!on, p_signed:p.signed_senders}).then(function(r){
      if(r.ok){ p.link_on = !on; toast(!on ? L('اللينك مفتوح','Link is open') : L('اللينك مقفول','Link is closed')); paintMe(data); }
      else toast(errMsg(r.error));
    });
  };
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function(b){
    b.onclick = function(){
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function(x){ x.setAttribute('aria-selected','false'); });
      b.setAttribute('aria-selected','true');
      var t = b.getAttribute('data-tab');
      if(t === 'inbox') paintInbox(data);
      else if(t === 'profile') paintProfileTab(data);
      else paintOps(data);
    };
  });
  paintInbox(data);
}

function paintInbox(data){
  var box = q('#tabBody');
  box.innerHTML = '<div class="skeleton" style="height:90px"></div>';
  api('inbox', {p_token:tok.get()}).then(function(r){
    if(!r.ok){ authFail(); return; }
    var msgs = r.messages || [];
    if(!msgs.length){
      box.innerHTML = '<div class="empty"><div class="glyph">همسة</div><h3>' + L('لسه مفيش همسات','No whispers yet') + '</h3>' +
        '<p>' + L('انشر لينك صفحتك، وأول همسة توصلك هتظهر هنا.','Share your page link. The first whisper that arrives shows up here.') + '</p></div>';
      return;
    }
    box.innerHTML = msgs.map(function(m){
      var unread = m.status === 'new';
      return '<article class="msg' + (unread?' unread':'') + '" data-id="' + m.id + '">' +
        (m.from ? '<div class="msg-from">' + L('من ', 'from ') + '<a href="u/' + esc(m.from.handle) + '" data-link>@' + esc(m.from.handle) + '</a> · ' + esc(m.from.display) + '</div>' : '') +
        '<p class="msg-body">' + esc(m.body) + '</p>' +
        '<div class="msg-foot"><span class="msg-time">' + timeAgo(m.at) + '</span>' +
        '<div class="msg-actions">' +
          '<button class="icon-btn" data-act="report">' + L('بلّغ','Report') + '</button>' +
          '<button class="icon-btn danger" data-act="block">' + L('احظر','Block') + '</button>' +
          '<button class="icon-btn danger" data-act="delete">' + L('امسح','Delete') + '</button>' +
        '</div></div></article>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('.msg'), function(el){
      var id = el.getAttribute('data-id');
      el.querySelectorAll('[data-act]').forEach(function(b){
        b.onclick = function(){
          var act = b.getAttribute('data-act');
          if(act === 'delete'){
            confirmDialog(L('تمسح الهمسة؟','Delete this whisper?'), L('مش هترجع تاني.','It will not come back.'), L('امسح','Delete'), function(){
              api('delete_message', {p_token:tok.get(), p_id:id}).then(function(r){
                if(r.ok){ el.style.opacity = 0; setTimeout(function(){ el.remove(); }, 220); toast(L('اتمسحت','Deleted')); }
              });
            });
          } else if(act === 'block'){
            confirmDialog(L('تحظر المرسل؟','Block the sender?'), L('رسايله الجديدة مش هتوصلك، وكل رسايله عندك هتتشال.','Their future messages will not reach you, and their messages already here are removed.'), L('احظر','Block'), function(){
              api('block_sender', {p_token:tok.get(), p_id:id}).then(function(r){
                if(r.ok){ toast(L('اتحظر','Blocked')); paintInbox(data); }
              });
            });
          } else {
            reportDialog(id, data);
          }
        };
      });
      if(unread) api('mark_read', {p_token:tok.get(), p_id:id}).catch(function(){});
    });
  });
}

function reportDialog(id, data){
  var reasons = [
    [L('إساءة أو تهديد','Abuse or threats'), 'abuse'],
    [L('كلام جنسي','Sexual content'), 'sexual'],
    [L('بيانات شخصية','Personal data'), 'pii'],
    [L('سبام أو إعلان','Spam'), 'spam'],
    [L('حاجة تانية','Something else'), 'other']
  ];
  var picked = 'abuse';
  var html = '<div class="chips" id="reasonChips">' + reasons.map(function(r,i){
    return '<button class="chip" data-r="' + r[1] + '" aria-pressed="' + (i===0?'true':'false') + '">' + r[0] + '</button>';
  }).join('') + '</div>';
  modal(L('ليه بتبلّغ؟','Why are you reporting this?'), html, [
    {label:L('إلغاء','Cancel'), cls:'quiet', onClick:closeModal},
    {label:L('ابعت البلاغ','Send report'), cls:'primary', onClick:function(){
      api('report_message', {p_token:tok.get(), p_id:id, p_reason:picked}).then(function(r){
        closeModal();
        if(r.ok){ toast(L('وصل البلاغ. الهمسة اتشالت من صندوقك.','Report sent. The whisper is gone from your inbox.')); paintInbox(data); }
        else toast(errMsg(r.error));
      });
    }}
  ]);
  q('#reasonChips').addEventListener('click', function(e){
    var b = e.target.closest('.chip'); if(!b) return;
    Array.prototype.forEach.call(this.querySelectorAll('.chip'), function(c){ c.setAttribute('aria-pressed','false'); });
    b.setAttribute('aria-pressed','true'); picked = b.getAttribute('data-r');
  });
}
function confirmDialog(title, body, okLabel, onOk){
  modal(title, '<p style="color:var(--ink-soft);font-size:14.5px;margin:0">' + body + '</p>', [
    {label:L('إلغاء','Cancel'), cls:'quiet', onClick:closeModal},
    {label:okLabel, cls:'primary', onClick:function(){ closeModal(); onOk(); }}
  ]);
}

function paintProfileTab(data){
  var p = data.profile;
  var box = q('#tabBody');
  box.innerHTML = '<div class="card form-card">' +
    '<div class="field"><label>' + L('الاسم اللي هيظهر','Display name') + '</label>' +
      '<input class="input" id="pfDisplay" maxlength="40" value="' + esc(p.display) + '"></div>' +
    '<div class="field"><label>' + L('نبذة قصيرة (اختياري)','Short bio (optional)') + '</label>' +
      '<textarea class="input" id="pfBio" maxlength="140" style="min-height:88px" placeholder="' + L('سطر عنك، لو حابب.','A line about you, if you like.') + '">' + esc(p.bio) + '</textarea></div>' +
    '<div class="switch"><div><p>' + L('اسم المرسل يظهر','Show who sent') + '</p><small>' + L('مفتوح: اللي بيبعت لازم يدخل بحسابه وانت تشوف اسمه. مقفول: أي حد يبعت من غير حساب وانت متعرفش مين هو.','On: senders must sign in and you see their name. Off: anyone sends without an account and you never learn who they are.') + '</small></div>' +
      '<button class="toggle" id="signedToggle" role="switch" aria-checked="' + (p.signed_senders ? 'true':'false') + '" aria-label="' + L('اسم المرسل يظهر','Show who sent') + '"></button></div>' +
    '<button class="btn primary" id="pfSave" style="width:100%">' + L('احفظ','Save') + '</button>' +
    '<div class="hint" id="pfMsg" style="text-align:center;margin-top:10px"></div>' +
  '</div>' +
  '<div class="card">' +
    '<p style="margin:0 0 4px;font-size:14px">' + L('الإيميل بتاعك','Your email') + '</p>' +
    '<p class="hint" style="margin:0">' + L('مش بيظهر لحد. مش بنبعت منه رسايل للزوار.','Never shown to anyone. Not used to email visitors.') + '</p>' +
    '<button class="btn quiet" id="logoutBtn" style="margin-top:12px;padding-inline:0;color:var(--danger)">' + L('اخرج من الحساب','Sign out') + '</button>' +
  '</div>';
  q('#pfSave').onclick = function(){
    var d = q('#pfDisplay').value.trim(), b = q('#pfBio').value.trim();
    api('save_profile', {p_token:tok.get(), p_display:d, p_bio:b, p_link_on:p.link_on, p_signed:p.signed_senders}).then(function(r){
      if(r.ok){ p.display = r.profile.display; p.bio = r.profile.bio; toast(L('اتحفظ','Saved')); }
      else toast(errMsg(r.error));
    });
  };
  q('#signedToggle').onclick = function(){
    var el = this, on = el.getAttribute('aria-checked') === 'true';
    el.setAttribute('aria-checked', on ? 'false' : 'true');
    api('save_profile', {p_token:tok.get(), p_display:p.display, p_bio:p.bio, p_link_on:p.link_on, p_signed:!on}).then(function(r){
      if(r.ok){ p.signed_senders = !on; toast(!on ? L('المرسل هيظهر باسمه','Senders will be named') : L('المرسل مجهول','Senders are anonymous')); }
      else { el.setAttribute('aria-checked', on ? 'true' : 'false'); toast(errMsg(r.error)); }
    });
  };
  q('#logoutBtn').onclick = function(){
    api('logout', {p_token:tok.get()}).catch(function(){});
    tok.set(null); toast(L('خرجت','Signed out')); go('/');
  };
}

function paintOps(data){
  var box = q('#tabBody');
  box.innerHTML = '<div class="skeleton" style="height:90px"></div>';
  api('operator_queue', {p_token:tok.get()}).then(function(r){
    if(!r.ok){ box.innerHTML = '<div class="empty"><p>' + L('مش متاح.','Not available.') + '</p></div>'; return; }
    var msgs = r.messages || [];
    if(!msgs.length){ box.innerHTML = '<div class="empty"><div class="glyph">✓</div><h3>' + L('مفيش بلاغات','No reports') + '</h3><p>' + L('كل حاجة تمام.','All clear.') + '</p></div>'; return; }
    box.innerHTML = msgs.map(function(m){
      return '<article class="msg" data-id="' + m.id + '">' +
        '<p class="msg-body">' + esc(m.body) + '</p>' +
        '<div class="msg-foot"><span class="msg-time">' + L('عند @' + m.to, 'to @' + m.to) + ' · ' + (lang==='ar'? m.reports.toLocaleString('ar-EG') : m.reports) + ' ' + L('بلاغ','reports') + ' · ' + timeAgo(m.at) + '</span>' +
        '<div class="msg-actions"><button class="icon-btn danger" data-remove>' + L('امسح نهائي','Remove') + '</button></div></div></article>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-remove]'), function(b){
      b.onclick = function(){
        var id = b.closest('.msg').getAttribute('data-id');
        api('operator_remove', {p_token:tok.get(), p_id:id}).then(function(){ toast(L('اتمسحت','Removed')); paintOps(data); });
      };
    });
  });
}

function viewAbout(){
  return '<section class="view about">' +
    '<h2 class="title">' + L('الحدود والخ خصوصية','Limits and privacy') + '</h2>' +
    '<p>' + L('همسة معمولة عشان الناس تقول حاجة مش قادرة تقولها. عشان تفضل كده، مفيش فيها حسابات مزعجة ولا بيانات كتير، وفيها حدود واضحة.','Hamsa exists so people can say what they cannot say out loud. To keep that true, it collects little and it draws clear lines.') + '</p>' +
    '<h2>' + L('إيه اللي الفلتر بيمسكه','What the filter catches') + '</h2>' +
    '<ul>' +
      '<li>' + L('أرقام تليفونات (٨ أرقام أو أكتر، عربي أو إنجليزي).','Phone numbers (8+ digits, Arabic or Western numerals).') + '</li>' +
      '<li>' + L('إيميلات وأسماء مستخدمين (@).','Emails and @handles.') + '</li>' +
      '<li>' + L('لينكات وأسماء مواقع.','Links and domain names.') + '</li>' +
      '<li>' + L('قائمة شتايم بالعربي والإنجليزي، وكلمات تهديد مباشرة زي "هقتلك".','A blocklist of Arabic and English slurs, plus direct threats.') + '</li>' +
      '<li>' + L('أي رسالة أطول من ٢٨٠ حرف.','Anything longer than 280 characters.') + '</li>' +
    '</ul>' +
    '<h2>' + L('إيه اللي مش بيمسكه','What it does not catch') + '</h2>' +
    '<ul>' +
      '<li>' + L('التلميح والكلام الوقح اللي مفيش فيه كلمة محظورة.','Implication, and cruelty written without a blocked word.') + '</li>' +
      '<li>' + L('التهديد المكتوب بشكل غير مباشر، أو التريقة اللي بتوجع.','Indirect threats, and mockery that still hurts.') + '</li>' +
      '<li>' + L('رقم مقسوم بحروف أو مسافات غريبة، أو إيميل متكتب بطريقة ملتوية.','A number split with letters, or an email written to dodge the pattern.') + '</li>' +
      '<li>' + L('لهجات وكلمات مش في القائمة.','Dialects and words the list does not know.') + '</li>' +
    '</ul>' +
    '<div class="note">' + L('عشان كده في زرار بلاغ على كل همسة، وزرار حظر للمرسل. الرسالة المبلّغ عنها بتتشال من صندوقك على طول، وبتتشال من الموقع خالص لما تاخد ٣ بلاغات.','That is why every whisper has a report button and every sender can be blocked. A reported whisper leaves your inbox at once, and leaves the site entirely once it collects 3 reports.') + '</div>' +
    '<h2>' + L('الحظر','Blocking') + '</h2>' +
    '<p>' + L('الحظر بيمنع رسايل المرسل ده من إنها توصلك، وبيشيل اللي عنده بالفعل. بنعرف المرسل من بصمة المتصفح بتاعته ومن شبكته. لو غيّر الاتنين، ممكن يتهرب من الحظر — عندك وقتها البلاغ.','Blocking stops that sender\'s messages from reaching you and removes the ones already there. We recognise a sender by their browser token and their network. Someone who changes both can slip past a block, which is what reporting is for.') + '</p>' +
    '<h2>' + L('الخصوصية','Privacy') + '</h2>' +
    '<ul>' +
      '<li>' + L('بناخد منك اسم يظهر، إيميل، وكلمة سر. مفيش رقم تليفون، ومفيش أي بيانات تانية.','We take a display name, an email and a password. No phone number, nothing else.') + '</li>' +
      '<li>' + L('الإيميل مش بيظهر في صفحتك ولا في أي رسالة.','Your email never appears on your page or in any message.') + '</li>' +
      '<li>' + L('المرسل مش بيسجّل، وبنحفظ بصمة مشفّرة لشبكته بس عشان منع السبام والحظر. مش بنربطها بالرسالة اللي بيبعتها.','Senders do not sign up. We keep a hashed fingerprint of their network only for rate limits and blocking, never attached to a name.') + '</li>' +
      '<li>' + L('مفيش إعلانات، مفيش تتبّع، ومفيش بيع بيانات.','No ads, no tracking, no data selling.') + '</li>' +
    '</ul>' +
    '<h2>' + L('الاستضافة','Hosting') + '</h2>' +
    '<p>' + L('الموقع على خطة مجانية. لو الاستضافة قررت توقف الموقع، أو قاعدة البيانات نامت بعد فترة من غير زيارات، الموقع ممكن يتقفل مؤقتاً. ده حد حقيقي في النسخة المجانية.','The site runs on free tiers. If the host removes the deployment, or the database pauses after a long quiet spell, the site can go offline. That is a real limit of the free version.') + '</p>' +
  '</section>';
}

/* ---------- wiring ---------- */
function wireHome(){
  var b = q('#openSend');
  if(!b) return;
  b.onclick = function(){
    modal(L('عندك لينك؟','Have a link?'), '<div class="field"><label>' + L('اسم المستخدم','The handle') + '</label><div class="handle-wrap"><span class="at">/u/</span><input id="gotHandle" placeholder="nour" maxlength="20"></div></div>', [
      {label:L('إلغاء','Cancel'), cls:'quiet', onClick:closeModal},
      {label:L('افتح الصفحة','Open page'), cls:'primary', onClick:function(){
        var v = (q('#gotHandle').value||'').trim().toLowerCase().replace(/[^a-z0-9_]/g,'');
        if(!v){ toast(L('اكتب الاسم','Type the handle')); return; }
        closeModal(); go('/u/' + v);
      }}
    ]);
    setTimeout(function(){ var i = q('#gotHandle'); if(i) i.focus(); }, 60);
  };
}
function wireAuth(){
  var f = q('#authForm'); if(!f) return;
  var isLogin = location.search.indexOf('login') > -1;
  f.onsubmit = function(e){
    e.preventDefault();
    var err = q('#authErr'); err.hidden = true;
    var btn = f.querySelector('button[type=submit]');
    var d = {};
    Array.prototype.forEach.call(f.elements, function(el){ if(el.name) d[el.name] = el.value; });
    btn.disabled = true;
    var call = isLogin
      ? api('login', {p_handle:d.handle, p_password:d.password})
      : api('signup', {p_handle:d.handle, p_display:d.display, p_email:d.email, p_password:d.password});
    call.then(function(r){
      btn.disabled = false;
      if(r.ok){
        tok.set(r.token);
        toast(isLogin ? L('أهلاً بيك','Welcome back') : L('الحساب جاهز','Account ready'));
        var nx = new URLSearchParams(location.search).get('next');
        go(nx && nx.indexOf('/') === 0 ? nx : '/me');
        return;
      }
      err.textContent = errMsg(r.error); err.hidden = false;
    }).catch(function(e2){
      btn.disabled = false; err.textContent = L('حصلت مشكلة، جرّب تاني','Something went wrong, try again'); err.hidden = false;
      console.error(e2);
    });
  };
}
function authFail(){
  tok.set(null);
  toast(L('ادخل تاني','Sign in again'));
  go('/join?login', true);
}

function render(){
  setChrome();
  closeModal();
  var path = location.pathname;
  if(BASE !== '/' && path.indexOf(BASE) === 0) path = path.slice(BASE.length - 1);
  path = norm(path);
  if(path === '/'){
    app.innerHTML = viewHome(); wireHome(); document.title = 'همسة — رسالة من حد متعرفهوش';
  } else if(path === '/join'){
    app.innerHTML = viewJoin(location.search.indexOf('login') > -1 ? 'login' : 'signup'); wireAuth();
    document.title = L('حسابك — همسة','Your account — Hamsa');
  } else if(path.indexOf('/u/') === 0){
    var h = path.slice(3).toLowerCase().replace(/[^a-z0-9_]/g, '');
    app.innerHTML = viewProfile(h);
    api('view_profile', {p_handle:h}).then(function(d){
      paintProfile(h, d);
      document.title = d.ok ? (d.profile.display + ' — همسة') : 'همسة';
    }).catch(function(){ paintProfile(h, null); });
  } else if(path === '/me'){
    if(!tok.get()){ go('/join?login', true); return; }
    app.innerHTML = viewMe();
    api('me', {p_token:tok.get()}).then(function(r){
      if(!r.ok){ authFail(); return; }
      paintMe(r); document.title = L('حسابي — همسة','My account — Hamsa');
    }).catch(authFail);
  } else if(path === '/about'){
    app.innerHTML = viewAbout(); document.title = L('الحدود — همسة','Limits — Hamsa');
  } else {
    app.innerHTML = '<div class="empty"><div class="glyph">؟</div><h3>' + L('الصفحة مش موجودة','Page not found') + '</h3><p><a href="./" data-link>' + L('ارجع للرئيسية','Back home') + '</a></p></div>';
  }
}

document.addEventListener('click', function(e){
  var a = e.target.closest('a[data-link]');
  if(a && a.getAttribute('href') && a.getAttribute('href').indexOf('http') !== 0){
    e.preventDefault(); go(a.getAttribute('href'));
  }
});
window.addEventListener('popstate', render);

q('#langToggle').onclick = function(){
  lang = lang === 'ar' ? 'en' : 'ar';
  localStorage.setItem('hamsa.lang', lang);
  render();
};

render();
})();
