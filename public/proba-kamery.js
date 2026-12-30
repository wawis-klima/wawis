// WAWIS 15.74 — próba na iPadzie przy wejściu (właściciel 30.12.2026: zdjęcie przy odbiciu ma sens tylko bez pytania „Pozwól”).
// Strona sama, bez dotykania, włącza kamerę, robi jedno zdjęcie i ją wyłącza — tak jak robiłby to rejestrator przy odbiciu.
// Zdjęcie zostaje na ekranie: nic nie jest zapisywane ani wysyłane. Po próbie strona do usunięcia.
(function () {
  'use strict';
  var ASKING_MS = 6000; // kamera, która nie rusza tak długo, czeka na zgodę człowieka
  var REPEAT_MS = [60000, 120000, 300000, 600000, 1800000]; // coraz dłuższe przerwy: iPad cofa zgodę po czasie bez kamery
  var verdict = document.getElementById('verdict');
  var results = document.getElementById('results');
  var video = document.getElementById('video');
  var canvas = document.getElementById('photo');
  var good = 0;
  var bad = 0;
  var turn = 0;

  function say(state, text) { verdict.setAttribute('data-state', state); verdict.textContent = text; }
  function note(text) {
    var row = document.createElement('li');
    row.textContent = new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) + ' — ' + text;
    results.insertBefore(row, results.firstChild);
  }
  function summary() {
    if (bad) say('bad', 'Kamera pyta albo nie działa: ' + bad + ' z ' + (good + bad));
    else say('ok', 'Kamera działa bez pytania: ' + good + ' z ' + good);
  }
  function stop(stream) { stream.getTracks().forEach(function (track) { track.stop(); }); video.srcObject = null; }
  function snapshot(stream) {
    return new Promise(function (resolve, reject) {
      var limit = setTimeout(function () { reject(new Error('kamera nie pokazała obrazu')); }, 5000);
      function draw() {
        if (!video.videoWidth) { setTimeout(draw, 100); return; }
        clearTimeout(limit);
        var scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
        var width = video.videoWidth * scale;
        var height = video.videoHeight * scale;
        canvas.getContext('2d').drawImage(video, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        resolve();
      }
      video.srcObject = stream;
      Promise.resolve(video.play()).catch(function () { /* obraz sprawdzamy sami po wymiarach */ }).then(function () { setTimeout(draw, 300); });
    });
  }
  function reason(error) {
    if (error && error.name === 'NotAllowedError') return 'brak zgody na kamerę';
    if (error && (error.name === 'NotFoundError' || error.name === 'OverconstrainedError')) return 'nie znaleziono kamery';
    return (error && error.message) || 'błąd kamery';
  }
  function attempt() {
    var started = Date.now();
    var asked = false;
    var waiting = setTimeout(function () { asked = true; say('bad', 'iPad pyta o zgodę na kamerę'); }, ASKING_MS);
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } })
      .then(function (stream) {
        clearTimeout(waiting);
        var seconds = ((Date.now() - started) / 1000).toFixed(1).replace('.', ',');
        return snapshot(stream).then(function () { stop(stream); }, function (error) { stop(stream); throw error; }).then(function () {
          if (asked) { bad += 1; note('iPad czekał na „Pozwól” (' + seconds + ' s)'); } else { good += 1; note('zdjęcie zrobione, kamera ruszyła po ' + seconds + ' s'); }
        });
      })
      .catch(function (error) { clearTimeout(waiting); bad += 1; note(reason(error)); })
      .then(function () {
        summary();
        setTimeout(attempt, REPEAT_MS[Math.min(turn, REPEAT_MS.length - 1)]);
        turn += 1;
      });
  }

  if (!(navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || /[?&]start=1/.test(location.search))) {
    say('wait', 'Dodaj tę stronę do ekranu początkowego i otwórz ją z ikony „Próba kamery”.');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { bad += 1; note('ten iPad nie udostępnia kamery stronom'); summary(); return; }
  say('wait', 'Włączam kamerę… Niczego nie dotykaj.');
  attempt();
})();
