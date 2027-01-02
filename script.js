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

  // ISL이 다른 사이트 안에 채팅창을 넣는 것을 막으므로, PC에서는 브라우저 창의 오른쪽 아래에 맞춰 작은 창으로 엽니다.
  // 휴대폰이거나 팝업이 차단되면 링크 기본 동작대로 새 탭에서 열립니다.
  var chatWindow = null;

  // 가로로 긴 모니터에서도 멀리 떨어지지 않도록 모니터가 아닌 브라우저 창을 기준으로 위치를 정합니다.
  function chatFeatures() {
    var gap = 16;
    // 작은 창에 붙는 테두리(가로)와 제목·주소 표시줄(세로)의 대략적인 크기입니다.
    var frameX = 16;
    var frameY = 72;
    var width = Math.min(420, screen.availWidth - frameX);
    var height = Math.min(640, screen.availHeight - frameY);
    var left = window.screenX + window.outerWidth - width - frameX - gap;
    var top = window.screenY + window.outerHeight - height - frameY - gap;
    // 브라우저 창이 작거나 화면 밖으로 나가 있어도 채팅창 전체가 그 모니터 안에 보이게 합니다.
    // 왼쪽에 둔 보조 모니터는 좌표가 음수이므로 availLeft와 availTop을 기준으로 합니다.
    if (typeof screen.availLeft === 'number' && typeof screen.availTop === 'number') {
      left = Math.max(screen.availLeft, Math.min(left, screen.availLeft + screen.availWidth - width - frameX));
      top = Math.max(screen.availTop, Math.min(top, screen.availTop + screen.availHeight - height - frameY));
    }
    return 'popup=yes,width=' + width + ',height=' + height + ',left=' + Math.round(left) + ',top=' + Math.round(top);
  }

  document.querySelector('.chat-btn').addEventListener('click', function (event) {
    if (detected === 'mobile' || event.ctrlKey || event.shiftKey || event.metaKey) { return; }
    // 이미 열려 있으면 대화가 끊기지 않도록 다시 불러오지 않고 앞으로 가져옵니다.
    if (chatWindow && !chatWindow.closed) {
      event.preventDefault();
      chatWindow.focus();
      return;
    }
    chatWindow = window.open(this.href, '_blank', chatFeatures());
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
