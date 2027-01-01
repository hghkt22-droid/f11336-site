(function () {
  'use strict';

  var ua = navigator.userAgent;
  // iPadOS의 Safari는 자신을 Mac으로 알리므로 터치 지원 여부로 구분합니다.
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var isMac = /Macintosh/.test(ua) && !isIOS;
  var isWin = /Windows NT/.test(ua);
  var detected = isIOS || isAndroid ? 'mobile' : isMac ? 'mac' : 'win';

  var tabs = document.querySelectorAll('.os button');
  var panels = document.querySelectorAll('[data-for]');
  var status = document.querySelector('.status');
  var timer;
  var runGuide = document.querySelector('.run');

  function show(os) {
    tabs.forEach(function (tab) {
      tab.setAttribute('aria-pressed', String(tab.dataset.os === os));
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.dataset.for !== os;
    });
  }

  function announce() {
    clearTimeout(timer);
    status.textContent = '다운로드를 요청했습니다. 시작되지 않으면 버튼을 다시 눌러 주세요.';
    runGuide.hidden = false;
  }

  document.documentElement.classList.add('js');
  document.querySelector('.os').hidden = false;
  show(detected);

  // 휴대폰에서는 해당 기기의 스토어 버튼만 보여 줍니다.
  if (detected === 'mobile') {
    document.querySelectorAll('[data-store="' + (isIOS ? 'android' : 'ios') + '"]').forEach(function (link) {
      link.hidden = true;
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      clearTimeout(timer);
      status.textContent = '';
      runGuide.hidden = true;
      show(tab.dataset.os);
    });
  });

  document.querySelectorAll('[data-download]').forEach(function (link) {
    link.addEventListener('click', announce);
  });

  document.querySelector('.run-close').addEventListener('click', function () {
    runGuide.hidden = true;
  });

  // 브라우저는 웹페이지에서 PC 폴더를 직접 여는 것을 막으므로 주소를 복사해 줍니다.
  var folder = document.getElementById('folder');
  var copyButton = document.querySelector('.copy');
  var copied = document.querySelector('.copied');

  // 클립보드 API는 HTTPS에서만 동작하므로 HTTP에서는 예전 방식으로 복사합니다.
  function copyBySelection() {
    var range = document.createRange();
    range.selectNodeContents(folder);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    var ok = document.execCommand('copy');
    if (ok) { selection.removeAllRanges(); }
    copied.textContent = ok
      ? '복사했습니다. 이제 Win + R을 누르고 붙여 넣으세요.'
      : '주소가 선택되었습니다. Ctrl + C를 눌러 복사하세요.';
  }

  copyButton.hidden = false;
  copyButton.addEventListener('click', function () {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(folder.textContent).then(function () {
        copied.textContent = '복사했습니다. 이제 Win + R을 누르고 붙여 넣으세요.';
      }, copyBySelection);
    } else {
      copyBySelection();
    }
  });

  // ISL이 다른 사이트 안에 채팅창을 넣는 것을 막으므로, PC에서는 화면 오른쪽 아래에 작은 창으로 엽니다.
  // 휴대폰이거나 팝업이 차단되면 링크 기본 동작대로 새 탭에서 열립니다.
  var chatWindow = null;
  document.querySelector('.chat-btn').addEventListener('click', function (event) {
    if (detected === 'mobile' || event.ctrlKey || event.shiftKey || event.metaKey) { return; }
    // 이미 열려 있으면 대화가 끊기지 않도록 다시 불러오지 않고 앞으로 가져옵니다.
    if (chatWindow && !chatWindow.closed) {
      event.preventDefault();
      chatWindow.focus();
      return;
    }
    var width = Math.min(420, screen.availWidth);
    var height = Math.min(640, screen.availHeight - 80);
    var left = (screen.availLeft || 0) + screen.availWidth - width - 24;
    var top = (screen.availTop || 0) + screen.availHeight - height - 72;
    chatWindow = window.open(this.href, '_blank', 'popup=yes,width=' + width + ',height=' + height + ',left=' + left + ',top=' + top);
    if (chatWindow) {
      event.preventDefault();
      chatWindow.opener = null;
    }
  });

  // 기존 페이지처럼 Windows와 Mac에서는 1초 뒤 다운로드를 자동으로 시작합니다.
  if (isWin || isMac) {
    status.textContent = '잠시 후 다운로드가 자동으로 시작됩니다.';
    timer = setTimeout(function () {
      announce();
      window.location.href = document.querySelector('[data-for="' + detected + '"] [data-download]').href;
    }, 1000);
  }
})();
