import { initialize, show, resetCamera, pause } from "./stage.js";
import { worlds } from "./worlds.js";
const $ = (s) => document.querySelector(s);
const all = (s) => Array.from(document.querySelectorAll(s));
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const affinities = ["Lôi", "Phong", "Nham"];
const symbols = ["electro", "anemo", "geo"];
const pieces = [
  {
    location: "Đảo Narukami",
    concept: "Đèn đá và cánh hoa",
    description:
      "Mình xếp từng phiến đá theo độ dốc của lối lên đền. Những sợi thừng bện dưới xà ngang được dựng thành ba đường xoắn. Cánh hoa bay theo quỹ đạo riêng để gợi cảm giác gió lùa qua tán cây.",
  },
  {
    location: "Đồi Phong Khởi",
    concept: "Cơ cấu chuyển động",
    description:
      "Mình dựng cánh buồm từ những mảnh vải cong, nẹp đồng và nan gỗ. Bốn cánh quay quanh một trục riêng trước ban công. Các viên ngói xếp chồng lên nhau và nhỏ dần về phía đỉnh tháp.",
  },
  {
    location: "Ngọc Kinh Đài",
    concept: "Kết cấu mái đình",
    description:
      "Mình xếp các tầng mái từ rộng đến hẹp, nâng đầu đao ở mỗi góc rồi treo đèn lồng dưới hiên. Từ góc nhìn thấp, bạn có thể nhìn xuyên qua bốn mặt đình.",
  },
];
const skills = [
  {
    name: "Dựng hình",
    tool: "Blender",
    icon: "cube",
    copy: "Mình dựng pháp khí Thiên Tinh trong Blender, từ khung kim loại chạm nổi đến những viên ngọc nhỏ dọc theo dây treo.",
    more: "Mình chia mô hình thành năm phần để có thể xoay từng vòng độc lập. Các cạnh được vát nhẹ để bắt sáng khi người xem thay đổi góc nhìn.",
  },
  {
    name: "Lập trình đồ họa",
    tool: "Three.js · GLSL",
    icon: "orbit",
    copy: "Mình viết shader cho lõi Thiên Tinh. Khi đổi nguyên tố, màu pha lê, hoa văn và ánh sáng trong lõi cùng thay đổi.",
    more: "Các lớp nhiễu xoáy tạo chuyển động bên trong viên ngọc. Ánh phản chiếu ở viền phụ thuộc góc giữa bề mặt và camera.",
  },
  {
    name: "Tương tác",
    tool: "JavaScript · Web Audio",
    icon: "code",
    copy: "Mình kết hợp thao tác chuột, cảm ứng và bàn phím để bạn có thể quan sát từng chi tiết của mô hình.",
    more: "Phím mũi tên dùng để xoay, phím cộng và trừ để thu phóng, Home để về góc ban đầu. Nhạc nền được tổng hợp trực tiếp bằng Web Audio.",
  },
];
const rule = '<div class="rule">' + icon("spark") + "</div>";
const stats = (rows) =>
  "<dl>" +
  rows
    .map(([id, k, v]) => '<div class="stat"><dt>' + icon(id) + k + "</dt><dd>" + v + "</dd></div>")
    .join("") +
  "</dl>";
let section = "profile",
  region = 0,
  skill = 0;
const content = $("#content"),
  action = $("#action"),
  detail = $("#detail");
function panel() {
  const w = worlds[region];
  const projects = section === "projects";
  const selection = projects ? region : skill;
  let body = "",
    cta = "";
  if (section === "profile") {
    body = `<h1>Justin</h1><p class="subtitle">Creative 3D Developer</p><div class="rating" aria-label="Năm sao">★★★★★</div>
    <div class="level"><span>Cấp 90 / 90</span><span class="ascension" aria-hidden="true">${"<i></i>".repeat(6)}</span></div><div class="progress"></div>
    ${stats([
      ["pin", "Khu vực", w.region],
      [symbols[region], "Nguyên tố", affinities[region]],
      ["cube", "Dựng hình", "Blender"],
      ["code", "Đồ họa web", "Three.js"],
    ])}
    ${rule}<p class="description">Mình là Justin. Mình dựng những thế giới nhỏ trên web, từ pháp khí Thiên Tinh đến các hòn đảo nổi của Teyvat.</p>`;
    cta = "Xem tác phẩm";
  } else if (section === "story") {
    body = `<p class="kicker">Hồ Sơ</p><h1 class="secondary-title">Chuyện của Justin</h1>${rule}<div class="story-text"><p class="description">Mình thường dừng lại ở những góc nhỏ trong game. Một chiếc đèn dưới mái đình hay cánh hoa bay qua cổng đền cũng đủ để mình muốn dựng lại cảm giác ấy.</p><p class="description">Thiên Tinh là món đồ mình thiết kế riêng cho portfolio này. Mỗi nguyên tố dẫn đến một vùng đất và một mô hình khác nhau.</p></div>`;
    cta = "Khám phá Thiên Tinh";
  } else {
    const entries = projects ? worlds : skills;
    const buttons = entries
      .map(
        (item, i) =>
          `<button data-item="${i}" aria-pressed="${i === selection}">${projects ? '<img alt="" src="assets/preview-' + item.key + '.webp">' : icon(item.icon)}<span>${projects ? item.title : item.name}<small>${projects ? item.region : item.tool}</small></span></button>`,
      )
      .join("");
    body = `<p class="kicker">${projects ? "Tác Phẩm" : "Thiên Phú"} · 0${selection + 1} / 03</p><h1 class="secondary-title">${projects ? w.title : skills[skill].name}</h1><div class="tabs">${buttons}</div>${rule}<p class="description">${projects ? w.description : skills[skill].copy}</p>`;
    cta = projects ? "Chi tiết tác phẩm" : "Chi tiết thiên phú";
  }
  content.innerHTML = body;
  action.lastElementChild.textContent = cta;
  action.querySelector("use").setAttribute("href", projects ? "#gallery" : "#spark");
  if (!document.body.classList.contains("paused"))
    content.animate(
      [
        { opacity: 0, transform: "translateX(16px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280, easing: "ease-out" },
    );
}
function update() {
  document.body.dataset.element = region;
  document.body.dataset.page = section;
  $("#affinity").textContent = "Hệ " + affinities[region];
  $(".element-mark use").setAttribute("href", "#" + symbols[region]);
  all(".element").forEach((button, i) => button.setAttribute("aria-pressed", String(i === region)));
  all("nav button").forEach((button) => {
    if (button.dataset.page === section) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const url = new URL(location.href);
  url.hash = section === "projects" ? worlds[region].key : "";
  if (location.href !== url.href) history.replaceState(null, "", url);
  show(section, region);
  panel();
  if (audioContext?.state === "running") playNote([659, 783, 523][region], 0.55);
}
function navigate(next) {
  section = next;
  update();
  if (innerWidth <= 850) {
    const target =
      next === "projects"
        ? 0
        : Math.max(0, $("nav").getBoundingClientRect().top + scrollY - innerHeight * 0.25);
    window.scrollTo({ top: target, behavior: "instant" });
  }
}
function change(index) {
  region = (index + 3) % 3;
  update();
}
all(".element").forEach((button, index) => (button.onclick = () => change(index)));
all("nav button").forEach((button) => (button.onclick = () => navigate(button.dataset.page)));
$(".previous").onclick = () => change(region - 1);
$(".next").onclick = () => change(region + 1);
content.onclick = (e) => {
  const item = e.target.closest("[data-item]");
  if (!item) return;
  const i = Number(item.dataset.item);
  if (section === "skills") {
    skill = i;
    panel();
  } else change(i);
  content.querySelectorAll("button")[i].focus({ preventScroll: true });
};
function inspect(enabled) {
  document.body.classList.toggle("inspect", enabled);
  $("#focus span").textContent = enabled ? "Hiện giao diện" : "Ẩn giao diện";
  $("#focus use").setAttribute("href", enabled ? "#close" : "#expand");
  if (enabled && $("#stage").classList.contains("ready")) $("#model").focus({ preventScroll: true });
  else $("#focus").focus({ preventScroll: true });
}
$("#focus").onclick = () => inspect(!document.body.classList.contains("inspect"));
$("#reset").onclick = resetCamera;
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !detail.open && document.body.classList.contains("inspect")) inspect(false);
});
const freeze = $("#freeze");
function setPaused(stopped) {
  freeze.setAttribute("aria-pressed", String(stopped));
  freeze.title = stopped ? "Tiếp tục chuyển động" : "Dừng chuyển động";
  freeze.setAttribute("aria-label", freeze.title);
  freeze.querySelector("use").setAttribute("href", stopped ? "#play" : "#pause");
  pause(stopped);
  document.body.classList.toggle("paused", stopped);
}
freeze.onclick = () => setPaused(freeze.getAttribute("aria-pressed") !== "true");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
motionQuery.addEventListener("change", () => setPaused(motionQuery.matches));
setPaused(motionQuery.matches);
const fullscreen = $("#fullscreen");
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    inspect(true);
  }
};
document.addEventListener("fullscreenchange", () => {
  const inside = Boolean(document.fullscreenElement);
  fullscreen.title = inside ? "Thoát toàn màn hình" : "Toàn màn hình";
  fullscreen.setAttribute("aria-label", fullscreen.title);
  fullscreen.querySelector("use").setAttribute("href", inside ? "#close" : "#expand");
});
action.onclick = () => {
  if (section === "profile") {
    navigate("projects");
    return;
  }
  if (section === "story") {
    navigate("profile");
    inspect(true);
    return;
  }
  const project = section === "projects",
    piece = pieces[region],
    w = worlds[region],
    s = skills[skill];
  $("#details").innerHTML = project
    ? `<h2 id="detail-title">${w.title}</h2><img src="assets/preview-${w.key}.webp" alt="${w.title}"><p>${piece.location} · ${piece.concept}</p><p>${piece.description}</p>`
    : `<h2 id="detail-title">${s.name}</h2><p>${s.tool}</p><p>${s.more}</p>`;
  detail.showModal();
};
$("#dismiss").onclick = () => detail.close();
detail.onclick = (e) => {
  if (e.target === detail) detail.close();
};
function sky() {
  const canvas = $("#stars"),
    brush = canvas.getContext("2d");
  let seed = 124;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const particles = Array.from({ length: 105 }, () => ({
    x: rand(),
    y: rand(),
    r: 0.4 + rand() ** 3 * 2.2,
    phase: rand() * 6,
    speed: 0.0004 + rand() * 0.0012,
  }));
  let time = 0,
    last = 0;
  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    paint();
  }
  function paint() {
    const { width: w, height: h } = canvas;
    brush.clearRect(0, 0, w, h);
    for (const star of particles) {
      const x = star.x * w + Math.sin(star.phase + time * 0.0003) * 14,
        y = (star.y * h - ((time * star.speed) % h) + h) % h;
      const radius = star.r * (0.88 + 0.15 * Math.sin(star.phase + time * 0.001));
      brush.fillStyle = star.r > 2 ? "#fff3c9" : "#f8ebffb8";
      brush.shadowColor = "#f3d8ff";
      brush.shadowBlur = radius * 4;
      brush.beginPath();
      if (star.r > 1.84) {
        brush.moveTo(x, y - 2.7 * radius);
        brush.lineTo(x + radius * 0.46, y - radius * 0.52);
        brush.lineTo(x + 1.7 * radius, y);
        brush.lineTo(x + radius * 0.46, y + radius * 0.52);
        brush.lineTo(x, y + 2.7 * radius);
        brush.lineTo(x - radius * 0.46, y + radius * 0.52);
        brush.lineTo(x - 1.7 * radius, y);
        brush.lineTo(x - radius * 0.46, y - radius * 0.52);
      } else brush.arc(x, y, radius, 0, 2 * Math.PI);
      brush.fill();
    }
  }
  function step(now) {
    if (now - last > 42) {
      if (!document.hidden && !document.body.classList.contains("paused")) {
        time += Math.min(70, now - last);
        paint();
      }
      last = now;
    }
  }
  resize();
  window.addEventListener("resize", resize);
  setInterval(() => step(performance.now()), 50);
}
let audioContext;
let melodyTimer;
let noteIndex = 0;
const soundButton = $("#audio");
if (!window.AudioContext) soundButton.hidden = true;
function playNote(frequency, duration = 2.4) {
  if (!audioContext || audioContext.state !== "running") return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.048, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(now + duration);
}
function playMelody() {
  const melody = [293.66, 440, 493.88, 369.99, 329.63, 440, 587.33, 493.88];
  playNote(melody[noteIndex++ % melody.length]);
}
soundButton.addEventListener("click", async () => {
  soundButton.disabled = true;
  try {
    const enabled = soundButton.getAttribute("aria-pressed") === "true";
    if (enabled) {
      clearInterval(melodyTimer);
      await audioContext.suspend();
    } else {
      audioContext ??= new AudioContext();
      await audioContext.resume();
      playMelody();
      melodyTimer = setInterval(playMelody, 1800);
    }
    const label = enabled ? "Bật âm thanh" : "Tắt âm thanh";
    soundButton.setAttribute("aria-label", label);
    soundButton.setAttribute("aria-pressed", String(!enabled));
    soundButton.title = label;
    soundButton.querySelector("use").setAttribute("href", enabled ? "#mute" : "#sound");
  } finally {
    soundButton.disabled = false;
  }
});

function openLink() {
  const index = worlds.findIndex((world) => world.key === location.hash.slice(1));
  section = index < 0 ? "profile" : "projects";
  if (index >= 0) region = index;
  update();
}
sky();
initialize();
window.addEventListener("hashchange", openLink);
openLink();
