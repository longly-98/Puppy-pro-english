/* Dữ liệu tĩnh: trình độ, lộ trình, bài xếp lớp, cặp âm khó, huy hiệu */
var LEVELS = {
  A1: { n: 'Beginner', toeic: '120–224', d: 'Chào hỏi, giới thiệu, gọi món, hỏi đường bằng câu ngắn.' },
  A2: { n: 'Elementary', toeic: '225–549', d: 'Nói về quá khứ, kế hoạch, sức khỏe, hẹn gặp.' },
  B1: { n: 'Intermediate', toeic: '550–784', d: 'Phỏng vấn, kể chuyện, nêu ý kiến, xử lý sự cố.' },
  B2: { n: 'Upper-Intermediate', toeic: '785–940', d: 'Họp, thương lượng, thuyết trình, góp ý khéo.' }
};
var LV = ['A1', 'A2', 'B1', 'B2'];
var TRACKS = [
  { id: 'gt', n: 'Everyday English', ic: '💬', p: /^[ab]\d-/ },
  { id: 'it', n: 'IT', ic: '💻', p: /^it-/ },
  { id: 'ht', n: 'Hotels & Travel', ic: '🛎️', p: /^ht-/ },
  { id: 'lg', n: 'Logistics', ic: '🚢', p: /^lg-/ },
  { id: 'kt', n: 'Accounting & Finance', ic: '📈', p: /^kt-/ },
  { id: 'bh', n: 'Sales & Support', ic: '🎧', p: /^bh-/ }
];
/* 4 câu mỗi bậc, đáp án đúng đứng đầu. Đúng từ 3/4 thì lên bậc tiếp theo. */
var PLACE = {
  A1: [['She ___ a teacher.', ['is', 'are', 'am']], ['He ___ to work by bus.', ['goes', 'go', 'going']], ['How ___ are these shoes?', ['much', 'many', 'price']], ['There ___ two cafes on this street.', ['are', 'is', 'have']]],
  A2: [['I ___ my grandparents last weekend.', ['visited', 'visit', 'have visit']], ['You look tired. You ___ go to bed.', ['should', 'are', 'have']], ['This phone is ___ than my old one.', ['better', 'more good', 'best']], ['I enjoy ___ in the park.', ['running', 'to run', 'run']]],
  B1: [['I have worked here ___ 2023.', ['since', 'for', 'from']], ['I was cooking when the phone ___.', ['rang', 'was ringing', 'rings']], ['My order ___ to the wrong address.', ['was sent', 'sent', 'is send']], ['If it rains, we ___ at home.', ['will stay', 'stayed', 'would stayed']]],
  B2: [['She said she ___ call me later.', ['would', 'will to', 'is']], ['I should ___ you earlier. Sorry!', ['have told', 'told', 'have tell']], ['If I ___ more time, I would learn Japanese.', ['had', 'have', 'will have']], ['We can agree ___ the price stays the same.', ['as long as', 'as far as', 'so that']]]
};
/* Cặp âm người Việt hay lẫn: [từ 1, từ 2, mẹo] */
var PAIRS = [
  ['rice', 'rise', '-s cuối: rice đọc /s/ gió, rise đọc /z/ rung cổ họng'],
  ['ship', 'sheep', '/ɪ/ ngắn và lỏng, /i/ dài và căng môi'], ['live', 'leave', '/ɪ/ ngắn, /i/ dài'], ['sit', 'seat', '/ɪ/ ngắn, /i/ dài'],
  ['bad', 'bed', '/æ/ mở miệng rộng, /ɛ/ hẹp hơn'], ['man', 'men', '/æ/ mở miệng rộng, /ɛ/ hẹp hơn'],
  ['think', 'sink', '/θ/ đặt lưỡi giữa hai răng, /s/ thì không'], ['three', 'tree', '/θ/ thổi hơi qua lưỡi, /t/ bật'],
  ['they', 'day', '/ð/ lưỡi chạm răng và rung, /d/ bật'], ['she', 'see', '/ʃ/ tròn môi, /s/ mỉm môi'],
  ['price', 'prize', '/s/ gió, /z/ rung'], ['light', 'right', '/l/ lưỡi chạm nướu, /r/ cuộn lưỡi không chạm'],
  ['play', 'pray', '/l/ và /r/ sau phụ âm'], ['fan', 'van', '/f/ gió, /v/ rung'],
  ['cap', 'cab', 'Âm cuối /p/ và /b/: trước /b/ nguyên âm dài hơn'], ['back', 'bag', 'Trước /g/ nguyên âm dài hơn'],
  ['card', 'car', 'Nhớ bật âm cuối /d/'], ['five', 'fine', 'Âm cuối /v/ và /n/ khác nhau'],
  ['wash', 'watch', '/ʃ/ kéo dài, /tʃ/ bật'], ['work', 'walk', '/ɝ/ cuộn lưỡi, /ɔ/ thì không'],
  ['full', 'fool', '/ʊ/ ngắn, /u/ dài'], ['cheap', 'jeep', '/tʃ/ gió, /dʒ/ rung'],
  ['year', 'ear', 'Có âm /j/ ở đầu year'], ['worked', 'work', 'Đuôi -ed đọc /t/: worked']
];
var BADGES = [
  ['first', '🐾', 'First Steps', 'Xong 1 chặng', s => s.steps >= 1], ['unit', '🎾', 'Got the Ball', 'Xong trọn 1 bài', s => s.units >= 1],
  ['s3', '🔥', 'Three in a Row', 'Học 3 ngày liên tiếp', s => s.best >= 3], ['s7', '🌟', 'Full Week', 'Học 7 ngày liên tiếp', s => s.best >= 7], ['s30', '🏆', 'Loyal Pup', 'Học 30 ngày liên tiếp', s => s.best >= 30],
  ['talk', '💬', 'Easy Talker', 'Nói chuyện với 5 nhân vật', s => s.npc >= 5], ['speak', '🎙️', 'Brave Speaker', 'Đọc to 50 câu', s => s.spoke >= 50],
  ['w50', '📚', '50-Word Bag', 'Gặp 50 từ', s => s.words >= 50], ['w200', '🧠', '200-Word Store', 'Gặp 200 từ', s => s.words >= 200], ['w600', '🗝️', '600-Word Vault', 'Gặp 600 từ', s => s.words >= 600], ['c50', '🛤️', 'Long Road', 'Xong 50 chặng', s => s.steps >= 50], ['c250', '🚀', 'Unstoppable', 'Xong 250 chặng', s => s.steps >= 250], ['m10', '🤝', 'Well Connected', 'Nói chuyện với 30 nhân vật', s => s.npc >= 30], ['c1000', '🌈', 'Thousand Steps', 'Xong 1000 chặng', s => s.steps >= 1000], ['game', '🕹️', 'Smart Player', 'Chơi 10 ván', s => s.games >= 10],
  ['bs1', '⚔️', 'Boss Hunter', 'Hạ 1 trùm cuối', s => s.boss >= 1], ['bs10', '👑', 'Skip King', 'Hạ 10 trùm cuối', s => s.boss >= 10], ['sg1', '🔎', 'Junior Detective', 'Xong chương 1 của truyện', s => s.saga >= 5], ['sg4', '🕵️', 'Case Closed', 'Xem hết truyện phần 1', s => s.saga >= 20]
];
var PHRASES = [["Let's go!", 'Đi thôi!'], ['No worries.', 'Không sao đâu.'], ['Take your time.', 'Cứ từ từ nhé.'], ["You've got this!", 'Bạn làm được mà!'], ['Long time no see!', 'Lâu quá không gặp!'], ['It slipped my mind.', 'Tôi quên khuấy mất.'], ['Sounds good to me.', 'Tôi thấy ổn đấy.'], ["I'm on my way.", 'Tôi đang trên đường tới.'], ['Practice makes perfect.', 'Có công mài sắt có ngày nên kim.'], ['Better late than never.', 'Muộn còn hơn không.'], ["Let's call it a day.", 'Hôm nay nghỉ ở đây thôi.'], ['Piece of cake!', 'Dễ như ăn bánh!'], ['My bad.', 'Lỗi của tôi.'], ["It's up to you.", 'Tùy bạn quyết định.']];
/* Tên bài, tên đoạn, tên mẫu ngữ pháp hiện bằng tiếng Anh; tên tiếng Việt giữ ở trường tv */
{ const en = (o, k) => { o['tv' + (k === 't' ? '' : k)] = o[k]; o[k] = TEN[o[k]] || o[k]; }; for (const d of [...DOC, ...CLO]) { en(d, 't'); en(d, 'k'); } for (const d of [...DLG, ...TLK]) en(d, 't'); for (const u of UNITS) { u.gv = u.g[0]; u.g[0] = TEN[u.g[0]] || u.g[0]; } if (typeof SAGA !== 'undefined') SAGA.forEach(C => { en(C, 'n'); C.e.forEach(e => en(e, 't')); }); }
