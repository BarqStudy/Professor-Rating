import miyarMark from './miyar-mark.svg?raw';
import {createTimetable} from './timetable.js';
import {extractStudentTimetable} from './cloud.js';
import {isNative,nativePlatform,setupNative,shareNativeLink,shareNativeCard,publicDoctorUrl} from './native.js';
import {reviewDate} from './review-date.js';
import {parseDoctorBatch} from './doctor-batch.js';
import {reviewMetrics} from './review-metrics.js';
import {reviewLikeButton,createReviewLikes} from './review-likes.js';
import './review-likes.css';
import {reviewCarousel,bindReviewCarousel} from './review-carousel.js';
import './review-carousel.css';
import {createUniversitySelector} from './university-selector.js';
import {showUniversityEntrance,finishUniversityLoading} from './university-entrance.js';
import {homeIcon} from './home-icons.js';
import {openMajorRemoval} from './major-removal.js';
import {startupSkeleton,startupConnection} from './startup.js';
import {statNumber,animateStats} from './stats.js';
import {setupCursor} from './cursor.js';
import {setDisplayPreference} from './display-preferences.js';
import './settings.css';
import {setAppearance,toggleAppearance} from './appearance.js';
import './universities.css';
import {hasStaffRole,roleBadge,staffAdminPanel,bindStaffAdmin,staffUniversityIds,staffColleges} from './staff.js';
import {createNavigation} from './navigation.js';
import {openInstitutionRequest,institutionAdminPanel,bindInstitutionMail} from './institution-request.js';
import { getStudyPlans, setUploadedStudyPlans } from './study-catalogue.js';
import { createCourseAdvisor } from './course-advisor.js';
import { officeBadge } from './doctor-office.js';
import { createStudyPlanner } from "./study.js";
import {plansForStudent} from './student-major.js';
import "./study.css";
import { REVIEW_TAGS } from "../supabase/functions/miyar/tags.js";
import { createAssistant } from './assistant.js';
import { createDoctorCard } from "./doctor-card.js";
import { setupPwa, installPlatform } from "./pwa.js";
import "./style.css";
import "./interactions.css";
import "./theme.css";
import "./home-actions.css";
import "./directory.css";
import "./startup.css";
import "./stats.css";
import "./cursor.css";
import "./appearance.css";
import "./navigation.css";
import "./performance.css";
import "./interface-polish.css";
import "./course-finder.css";
import "./review-presentation.css";
import "./buttons.css";
import { setupInteractions } from "./interactions.js";
import { readJSON, storage } from "./storage.js";
import {
  api,
  extractStudyPlan,
  uploadPlatformFile,
  publishStudyPlan,
  updateStudyPlan,
  configured,
  ensureGuestSession,
  getGoogleSession,
  initializeAuth,
  signInGoogle,
  signInApple,
  signOutGoogle,
  clearGuestSession,
  shareStudentTimetable,
} from "./cloud.js";
let googleSession = null;
let guestProfile = null, presenceCount = null, presenceBusy = false;
const presenceTabId = crypto.randomUUID();
const readSharedTimetable = () => location.hash.startsWith('#s/') ? 'short:'+location.hash.slice(3) : location.hash.startsWith('#timetable/') ? location.hash.slice('#timetable/'.length) : null;
let sharedTimetablePayload = readSharedTimetable();
// Browser reloads use the page preview; new entries retain the animated gate.
const useEntryGate = performance.getEntriesByType('navigation')[0]?.type !== 'reload';
let compareIds = [];
let savedUpdates = [];
let requestUpdates = [];
let myRequestsData = [], requestsOwner = "", requestsLoading = false, requestsError = "";
let noticeOwner = "";
let authNotice = "";
let cloudMe = null,
  cloudStatus = configured ? "loading" : "demo",
  cloudError = "",
  cloudCatalogue = null,
  cloudQueue = null;
let cloudAuthPending = null;
let stopStatCounters = () => {};
let cloudBooting = configured, cloudLoadPending = null, authGeneration = 0, localSignOut = false;
let cloudQueueLoading = false;
let cloudPlansReady = !configured, cloudPlansPending = null, cloudPlansError = '';
const miyarAssistant = createAssistant({
  api,
  ensureGuestSession: async () => {
    guestProfile = await ensureGuestSession();
    const university = currentUniversityId();
    if (university && guestProfile.university_id !== university) guestProfile = await api('guest.university', { universityId: university });
    return guestProfile;
  },
  universityId: () => currentUniversityId(), universityName: () => selectedUniversity()?.name,
  configured: () => configured,
});
const demoAdmin = import.meta.env.DEV && !configured;
const icons = {
  settings:
    '<path d="m9 3-.5 3-2 1-2.8-1-2 3.5 2.3 2v2l-2.3 2 2 3.5 2.8-1 2 1 .5 3h4l.5-3 2-1 2.8 1 2-3.5-2.3-2v-2l2.3-2-2-3.5-2.8 1-2-1-.5-3Z"/><circle cx="11" cy="12" r="3"/>',
  logout: '<path d="M9 4H4v16h5m5-13 5 5-5 5m-6-5h14"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  star:
    '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  book:
    '<path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3Z M12 6v15"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  sun:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/>',
  shield:
    '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  compare: '<path d="M11 2v20M11 4H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5M16 4h2a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-2"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
  share:
    '<circle cx="18" cy="5" r="3"/><circle cx="5" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7-4M8 13l7 4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  chart: '<path d="M4 3v18h17M8 16v-5m5 5V7m5 9v-8"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5"/>',
  cap: '<path d="m2 8 10-5 10 5-10 5ZM6 10v7c4 3 8 3 12 0v-7m4-2v9"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  heart: '<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-5 5 8 15 8 15S25 10 20 5Z"/>',
  bell: '<path d="M5 17h14l-2-4V8a5 5 0 0 0-10 0v5Zm5 3h4"/>',
};
const ic = (n, c = "") =>
  `<svg class="icon ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${
    icons[n] || icons.star
  }</svg>`;
const verifiedBadge = '<span class="verified" role="img" aria-label="موثق من إدارة مِعيار" title="موثق من إدارة مِعيار"><svg class="verified-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8.603 3.799a4.49 4.49 0 0 1 6.794 0 4.49 4.49 0 0 1 4.804 4.804 4.49 4.49 0 0 1 0 6.794 4.49 4.49 0 0 1-4.804 4.804 4.49 4.49 0 0 1-6.794 0 4.49 4.49 0 0 1-4.804-4.804 4.49 4.49 0 0 1 0-6.794 4.49 4.49 0 0 1 4.804-4.804Z"/><path d="m8.3 12 2.4 2.4 5-5.1" fill="none" stroke="#fff" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const reviewLikes=createReviewLikes({api,ensureGuest:async()=>{if(!guestProfile)guestProfile=await ensureGuestSession();},isMember:()=>!!googleSession,ownerKey:()=>googleSession?.user.id||'guest',configured:()=>configured});
const studyPlanner = createStudyPlanner({icon:ic,
  universityName:()=>selectedUniversity()?.name,
  studentPlans:()=>configured?plansForStudent(getStudyPlans(),studentAcademicScope()):null,
  ownerKey:()=>googleSession?'member:'+googleSession.user.id:'guest',
  majorName:()=>selectedStudentMajor()?.name||'',
});
const courseAdvisor=createCourseAdvisor({api,modal,icon:ic,plans:studyPlanner.available,currentPlan:studyPlanner.current,onReviewLikes:root=>reviewLikes.mount(root),onRequestDoctor:(course,plan)=>requestDoctorForm({course,plan}),onDoctor:(id)=>cloudDoctorDetail(id),scopeKey:()=>[googleSession?.user.id||guestProfile?.id||'',currentUniversityId(),selectedStudentMajor()?.id].join(':'),onCompare:(plan,course)=>{courseAdvisor.select(plan.id,course.id);setPage('advisor');render();window.scrollTo({top:0});}});
let fileManager, studyImport, studyEditor, publishedReviews, reviewLinker, doctorScopeRemoval, reviewRejectionMail, adminWorkspace, adminToolsPending = null, adminToolsError = '';
function ensureAdminTools() {
  if (studyEditor || adminToolsPending) return adminToolsPending;
  adminToolsError = '';
  adminToolsPending = import('./admin-tools.js').then(({createAdminTools}) => {
    ({fileManager,studyImport,studyEditor,publishedReviews,reviewLinker,doctorScopeRemoval,reviewRejectionMail,adminWorkspace} = createAdminTools({
      api,uploadPlatformFile,extractStudyPlan,publishStudyPlan,updateStudyPlan,icon:ic,modal,reviewFlexibility:reviewUpdatesReady,doctorScopeEnabled:()=>cloudCatalogue?.features?.doctorScopeRemoval===true,rejectionMailEnabled:()=>cloudCatalogue?.features?.reviewRejectionEmail===true,
      catalogue:()=>cloudCatalogue,ownerKey:()=>googleSession?.user.id||'',
      onPlansChanged:async(message)=>{await refreshCloudCatalogue();render();toast(message);},
      onDoctorScopeRemoved:async(count)=>{adminChosen.clear();await Promise.all([refreshCloudCatalogue(),loadCloudQueue(false)]);document.body.classList.remove('modal-open');render();toast(`حُذف ${Number(count).toLocaleString('en-US')} دكتور من الدليل.`);},
      onReviewLinked:async()=>{await Promise.all([refreshCloudCatalogue(),loadCloudQueue(false),publishedReviews.reload()]);document.body.classList.remove('modal-open');render();toast('رُبط التقييم بالمادة المحددة.');},
      onReviewRemoved:async()=>{await Promise.all([refreshCloudCatalogue(),loadCloudQueue(false)]);render();toast('حُذف التقييم المنشور.');},
    }));
  }).catch(error=>{adminToolsError=error.message;}).finally(()=>{
    adminToolsPending=null;
    if(page==='admin'&&cloudMe?.isAdmin&&!document.querySelector('.modal-backdrop'))render();
  });
  return adminToolsPending;
}

const logo = `<span class="miyar-mark" aria-hidden="true">${miyarMark}</span>`;
const homeLogo = `<span class="home-brand-lockup">${logo}<svg class="home-brand-name" viewBox="0 0 64 24" aria-hidden="true" focusable="false"><text x="32" y="18" text-anchor="middle">مِـعـيــار</text></svg></span>`;
const initial = [{
  id: 1,
  name: "أحمد محمد العتيبي",
  major: "الهندسة المدنية",
  subjects: ["ميكانيكا هندسية", "تحليل إنشائي"],
  score: 96,
  count: 128,
  color: "olive",
  initials: "أ ع",
  verified: true,
  quote: "شرح واضح وأسلوب يخلّيك تحب المادة، ومتعاون جدًا مع الطلاب.",
}, {
  id: 2,
  name: "خالد عبدالله القحطاني",
  major: "الهندسة الكهربائية",
  subjects: ["دوائر كهربائية", "إلكترونيات 1"],
  score: 94,
  count: 96,
  color: "sand",
  initials: "خ ق",
  verified: true,
  quote: "دكتور متمكن، يربط الجانب النظري بالتطبيق بشكل جميل.",
}, {
  id: 3,
  name: "محمد علي الغامدي",
  major: "الهندسة الميكانيكية",
  subjects: ["ديناميكا حرارية", "ميكانيكا الموائع"],
  score: 92,
  count: 84,
  color: "blue",
  initials: "م غ",
  verified: false,
  quote: "يهتم بفهم الطالب، والأمثلة في المحاضرة تساعد كثيرًا.",
}, {
  id: 4,
  name: "عبدالرحمن سعد الحربي",
  major: "الهندسة الصناعية",
  subjects: ["بحوث العمليات", "إدارة الجودة"],
  score: 90,
  count: 72,
  color: "rose",
  initials: "ع ح",
  verified: true,
  quote: "من أفضل الدكاترة تعاملًا وتنظيمًا للمحتوى.",
}];
let saved = readJSON("athar-saved", []);
let reviews = configured ? [] : readJSON("athar-reviews", []);
let requests = configured ? [] : readJSON("athar-requests", []);
let doctors = configured ? [] : readJSON("athar-doctors", initial);
let colleges = configured ? [] : readJSON("athar-colleges", ["كلية الهندسة"]);
let majors = configured ? [] : readJSON("athar-majors", [
  "الهندسة المدنية",
  "الهندسة الكهربائية",
  "الهندسة الميكانيكية",
  "الهندسة الصناعية",
  "هندسة الحاسب",
]);
let studentProfile = configured ? null : readJSON("miyar-profile", null);
let signedOut = storage.getItem("miyar-session") === "signed-out";
let fontScale = Number(storage.getItem("miyar-font-scale")) || 1;
fontScale = Math.min(1.3, Math.max(.9, fontScale));
document.documentElement.style.setProperty("--font-scale", fontScale);
function displayName() {
  return studentProfile?.name ||
    ((storage.getItem("miyar-session") === "guest" || signedOut)
      ? "طالبنا"
      : "طالبنا");
}
let majorColleges = configured ? {} : readJSON("athar-major-colleges", {});
for (const m of majors) majorColleges[m] ??= "كلية الهندسة";
let activeCollege = "كلية الهندسة";
const timetable = createTimetable({ownerKey:()=>googleSession?'member:'+googleSession.user.id:'guest:'+(guestProfile?.id||'local'),extract:extractStudentTimetable,createShare:shareStudentTimetable,loadShare:token=>api('timetable.get',{token}),plan:()=>studyPlanner.current()});
const pageNames = ["timetable", "home", "ratings", "review", "saved", "requests", "developer", "admin", "ambassador", "assistant", "advisor", "universities"];
let page = pageNames.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", query = "", activeMajor = "الكل", savedOnly = false;
let collegeSelected = false;
const persist = () => {
  storage.setItem("athar-major-colleges", JSON.stringify(majorColleges));
  for (
    const [k, v] of Object.entries({
      saved,
      reviews,
      requests,
      doctors,
      colleges,
      majors,
    })
  ) storage.setItem("athar-" + k, JSON.stringify(v));
};
if (configured) {
  doctors = [];
  reviews = [];
  requests = [];
  colleges = [];
  majors = [];
  majorColleges = {};
  studentProfile = null;
}
if (storage.getItem("athar-theme") === "dark") {
  document.documentElement.dataset.theme = "dark";
}
const platformColors = [
  { id: "blue", name: "أزرق", hue: 218 },
  { id: "green", name: "أخضر", hue: 155 },
  { id: "pink", name: "وردي", hue: 330 },
  { id: "apple", name: "تفاحي", hue: 90 },
  { id: "violet", name: "بنفسجي", hue: 270 },
  { id: "amber", name: "عنبر", hue: 34 },
];
function applyPlatformColor(id) {
  const color = platformColors.find((item) => item.id === id) || platformColors[0];
  document.documentElement.dataset.color = color.id;
  document.documentElement.style.setProperty("--brand-hue", color.hue);
  if (id) {
    document.documentElement.dataset.logoColor = "selected";
    storage.setItem("miyar-color", color.id);
  }
}
applyPlatformColor(storage.getItem("miyar-color"));
function appearanceSettings() {
  return `<section class="appearance-settings"><h3>ألوان المنصة</h3><p>اختر لونك المفضل؛ يُحفظ تلقائيًا ويعمل بالنهار والليل.</p><div class="color-options" role="group" aria-label="لون المنصة">${platformColors.map((color) => `<button type="button" class="color-option" data-color-option="${color.id}" aria-pressed="${document.documentElement.dataset.color === color.id}" style="--swatch-hue:${color.hue}"><span class="color-swatch" aria-hidden="true">${ic("check")}</span>${color.name}</button>`).join("")}</div><h3>المظهر</h3><div class="appearance-modes" role="group" aria-label="مظهر المنصة"><button type="button" data-appearance="light" aria-pressed="${document.documentElement.dataset.theme !== 'dark'}">${ic("sun")} نهاري</button><button type="button" data-appearance="dark" aria-pressed="${document.documentElement.dataset.theme === 'dark'}">${ic("moon")} ليلي</button></div></section>`;
}
function displaySettings(){
  const select=(key,label,options)=>`<label>${label}<select data-display-setting="${key}">${options.map(([value,name])=>`<option value="${value}" ${document.documentElement.dataset[key]===value?'selected':''}>${name}</option>`).join('')}</select></label>`;
  return `<div class="settings-display-options">
    ${select('density','تباعد البطاقات',[['comfortable','مريح'],['compact','مضغوط']])}
    ${select('motion','الحركة والمؤثرات',[['system','حسب الجهاز'],['reduced','حركة أقل']])}
    ${select('cursor','مؤشر الماوس',[['enhanced','مؤشر مِعيار'],['native','مؤشر الجهاز']])}
  </div>`;
}
function nav() {
  return `<nav>${
    [["home", "home", "الرئيسية"], ["ratings", "star", "التقييمات"], ["saved", "bookmark", "المحفوظات"], ["timetable", "calendar", "جدولي الدراسي"], [
      "developer",
      "users",
      "من نحن",
    ]].map(([p, i, t]) =>
      `<button data-page="${p}" class="nav-item ${
        page === p ? "active" : ""
      }" aria-label="${t}">${ic(i)}${p==='timetable'?'<span class="nav-label-long">جدولي الدراسي</span><span class="nav-label-short" aria-hidden="true">جدولي</span>':`<span>${t}</span>`}${page === p ? "<i></i>" : ""}</button>`
    ).join("")
  }${
    (configured ? cloudMe?.isAdmin : demoAdmin)
      ? `<button data-page="admin" class="nav-item ${
        page === "admin" ? "active" : ""
      }">${ic("shield")}<span>${
        configured ? "لوحة الإدارة" : "إدارة تجريبية"
      }</span></button>`
      : hasStaffRole(cloudMe) ? `<button data-page="ambassador" class="nav-item ${page === 'ambassador' ? 'active' : ''}">${ic('cap')}<span>مساحة الفريق</span></button>` : ""
  }</nav>`;
}
const navigation=createNavigation({history,location,scrollY:()=>window.scrollY});
function setPage(next) {navigation.push(next);page=next;}
function previousPage(){
 document.body.classList.remove('modal-open');
 if(!navigation.back()){page='home';render();window.scrollTo({top:0});}
}

function renderStartup() {
  stopStatCounters();
  if (useEntryGate) showUniversityEntrance({loading:true});
  if (!document.querySelector('.platform-startup')) {
    document.querySelector('#app').innerHTML = useEntryGate ? startupConnection() : startupSkeleton(page);
    const retry = document.querySelector('#startup-retry');
    if (retry) retry.onclick = () => location.reload();
  }
}
let renderedRoute;
function render() {
  renderPage();
  if (!cloudBooting) finishUniversityLoading();
  const content = document.querySelector('#app main');
  if (!content || (cloudBooting && sharedTimetablePayload === null)) return;
  const route = content.matches('.timetable-public') ? 'shared-timetable'
    : content.matches('.university-entry-main') ? 'universities' : page;
  if (renderedRoute !== undefined && renderedRoute !== route) {
    content.classList.add('page-entering');
  }
  renderedRoute = route;
}
function renderPage() {
  adminWorkspace?.dispose();
  if(sharedTimetablePayload!==null){
    document.querySelector('#app').innerHTML=`<main class="timetable-public">${timetable.sharedPage(sharedTimetablePayload)}</main>`;
    timetable.bindShared(sharedTimetablePayload);
    return;
  }
  if (cloudBooting) { renderStartup(); return; }
  stopStatCounters();
  // Older links used a placeholder page solely behind the review dialog.
  if(page==='review'){
    page='home';
    history.replaceState({...history.state,...(history.state?.miyar?{miyar:{...history.state.miyar,page:'home'}}:{})},'',location.pathname+location.search);
  }
  if (page === 'universities' && onlyNajran()) {
    history.replaceState({...history.state, miyar:{...history.state?.miyar, page:'home'}}, '', location.pathname + location.search);
    page = 'home';
  }
  // Restore saved academic choices directly; only incomplete profiles and an
  // explicit university change open the university directory.
  if (!signedOut && configured && (page === 'universities' || needsUniversity())) { renderUniversityLanding(); return; }
  if (signedOut) {
    renderSignedOut();
    return;
  }
  document.querySelector("#app").innerHTML =
    `<aside><a class="brand" href="#" aria-label="مِعيار الرئيسية">${page==='home'?homeLogo:logo}</a><div class="nav-label">مساحتك الجامعية</div>${nav()}<div class="sidebar-bottom"><div class="side-note">${
      ic("cap")
    }<strong>رأيك يصنع فرقًا</strong><p>تجربتك اليوم، دليل زميلك بكرة.</p><span>صُنع للطلاب، من أجل الطلاب</span></div><button class="theme-toggle">${
      ic("moon")
    }<span>تبديل المظهر</span><span class="switch"></span></button><div class="user"><span class="user-avatar">${
      ic("users")
    }</span><div><b>${escapeHtml(displayName())}</b>${roleBadge(cloudMe,cloudCatalogue)}${
      googleSession ? "" : "<small>زائر · تصفّح بحرية</small>"
    }</div><span class="online"></span></div></div></aside><div class="main-wrap"><header><div class="mobile-brand" aria-label="مِعيار">${page==='home'?homeLogo:logo}</div><div class="breadcrumb">مساحتك الجامعية <span>/</span> <b>${
      ({
        home: "الرئيسية",
        ratings: "التقييمات",
        developer: "من نحن",
        review: "إضافة أو تقييم دكتور",
        saved: "المحفوظات",
        requests: "متابعة الطلبات",
        admin: "لوحة الإدارة",
        ambassador: "مساحة الفريق",
        assistant: "مساعد مِعيار",
        timetable: "جدولي الدراسي",
        advisor: "دكاترة المادة",
      })[page]
    }</b></div>${configured&&!onlyNajran()?`<button type="button" class="secondary header-change-university" id="header-change-university" title="${escapeHtml(selectedUniversity()?.name||'اختر جامعتك')}">${ic("cap")}<span>تغيير الجامعة</span></button>`:''}<div class="header-actions">${roleBadge(cloudMe,cloudCatalogue)?`<span class="header-member-role"><b>${escapeHtml(displayName().trim().split(/\s+/)[0])}</b>${roleBadge(cloudMe,cloudCatalogue)}</span>`:''}${
      !googleSession
        ? `<button class="google-account-button" id="google-account"><span class="google-g" aria-hidden="true">G</span><span>دخول Google</span></button>`
        : ""
    }<button class="icon-btn settings-trigger" id="open-settings" aria-label="الإعدادات" title="الإعدادات">${
      ic("settings")
    }</button><span class="semester"><i></i> الفصل الدراسي الأول 1448 هـ</span><button class="icon-btn" id="notice" aria-label="الإشعارات">${
      ic("bell")
    }${notificationBadge()}</button><button class="icon-btn mobile-theme" aria-label="تبديل المظهر">${
      ic("moon")
    }</button></div></header><main>${
      page !== "home"
        ? `<button class="page-close" id="page-close" aria-label="رجوع">${
          ic("arrow")
        } رجوع</button>`
        : ""
    }${
      configured&&cloudStatus==='loading'&&page==='advisor'
        ? connectionBanner()
        : page === "home"
        ? home()
        : page === "ratings"
        ? ratings()
        : page === "requests"
        ? requestsPage()
        : page === "saved"
        ? savedPage()
        : page === "admin"
        ? admin()
        : page === "ambassador"
        ? ambassadorPage()
        : page === "advisor"
        ? studyContent()
        : page === "timetable"
        ? timetable.page()
        : page === "assistant"
        ? miyarAssistant.page()
        : developer()
    }</main><footer><span>مِعيار © 2026 <i>·</i> كل تجربة تستحق أن تُروى</span><span><a href="${import.meta.env.BASE_URL}privacy.html">سياسة الخصوصية</a> · <a href="${import.meta.env.BASE_URL}terms.html">شروط الاستخدام</a></span><span>بُني بشغف لرحلتك الجامعية</span></footer>${page !== 'assistant' ? `<button type="button" class="assistant-launcher" data-page="assistant" aria-label="مساعد مِعيار"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z"/></svg><span>مساعد مِعيار</span></button>` : ''}</div><div id="modal-root"></div><div id="comparison-root"></div><div id="toast" role="status"></div>`;
  bind();
  stopStatCounters = animateStats(document.querySelector('.stats'));
  if (page === 'assistant') miyarAssistant.bind();
  if (page === 'timetable') timetable.bind();
  if (page === 'advisor') courseAdvisor.bind();
  if (page === 'home') bindHomeCourseCard();
  if (page === 'admin' && cloudMe?.isAdmin && !cloudQueue && !cloudQueueLoading) loadCloudQueue();
  if (page === "requests" && googleSession && requestsOwner !== googleSession.user.id && !requestsLoading) loadMyRequests();
  if(needsStudentMajor())queueMicrotask(()=>{if(needsStudentMajor()&&!document.querySelector('.modal-backdrop'))openStudentMajor();});
}
function studyContent() {
  if (!configured || cloudPlansReady) return courseAdvisor.page();
  if (!cloudPlansPending && !cloudPlansError) void refreshCloudStudyPlans().catch(()=>{});
  return `<section class="course-advisor study-loading"><div class="study-intro"><h1>دكاترة المادة</h1></div>${cloudPlansError?'<section class="panel"><p role="alert">تعذّر تحميل الخطط. أعد المحاولة.</p><button type="button" class="secondary" id="retry-study-plans">إعادة المحاولة</button></section>':'<div role="status" aria-busy="true"><p>جارٍ تحميل خطتك…</p><div class="study-loading-blocks" aria-hidden="true"><span class="startup-block"></span><span class="startup-block"></span><span class="startup-block"></span></div></div>'}</section>`;
}

function homeCourseCard(){return courseAdvisor.card({pending:configured&&!cloudPlansReady&&!cloudPlansError,error:configured&&!cloudPlansReady?cloudPlansError:''});}
function bindHomeCourseCard(){courseAdvisor.bindCard();document.querySelector('#finder-plans-retry')?.addEventListener('click',()=>{void refreshCloudStudyPlans().catch(()=>{});refreshHomeCourseCard();});}
function refreshHomeCourseCard(){const root=document.querySelector('.course-finder');if(page!=='home'||!root)return;root.outerHTML=homeCourseCard();bindHomeCourseCard();}
const actionDecoration = '<span class="action-decoration" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none"><path d="M50 8v84M8 50h84M20 20l60 60M20 80l60-60" stroke="currentColor" stroke-width="12"/></svg></span>';
function actionCardSurface(decoration = '') { return `<span class="action-card-surface" aria-hidden="true"><span class="action-card-fill">${decoration}</span></span>`; }
function home() {
  return `${connectionBanner()}<section class="welcome"><div><h1>أهلًا ${
    escapeHtml(displayName().trim().split(/\s+/)[0])
  } ${roleBadge(cloudMe,cloudCatalogue)}<br>اختيارك اليوم، <em>يبدأ بمِعيار.</em></h1><div class="welcome-tags"><span>${
    ic("shield")
  } هويتك لا تظهر في التقييم</span><span>${
    ic("users")
  } من الطلاب للطلاب</span></div></div><div class="hero-art" aria-hidden="true"><span class="orbit orbit-one"></span><span class="orbit orbit-two"></span><span class="spark s1">✧</span><span class="spark s2">✦</span><div class="art-dot d1"></div><div class="art-dot d2"></div><div class="float-note note-one">${
    ic("check")
  } اختيار موفّق</div><div class="big-star">${
    ic("star")
  }</div><div class="art-card"><div class="art-card-icon">${
    ic("cap")
  }</div><div class="art-lines"><b></b><i></i></div><div class="art-stars">★★★★★</div><span>تجارب صادقة، بمعيارك</span></div><div class="float-note note-two">${
    ic("heart")
  } رأيك يهمّنا</div></div></section><section class="search-block"><div class="search-input">${
    ic("search")
  }<input id="search" placeholder="ابحث باسم الدكتور أو المادة…" aria-label="ابحث باسم الدكتور أو المادة" value="${
    escapeHtml(query)
  }"><button type="button" id="clear-search" class="clear-search" aria-label="مسح البحث" title="مسح البحث" ${query ? "" : "hidden"}>${ic("close")}</button></div><button class="filter-button" id="filter">${
    ic("filter")
  }<span>${
    escapeHtml(collegeSelected ? activeCollege : "كل الكليات")
  }</span><svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></section><section class="quick-actions"><button class="action-card browse rate-existing" data-page="ratings">${actionCardSurface()}${homeIcon("ratings")}<div><h2>الدكاترة وتقييماتهم</h2><p>استعرض الدكاترة وتقييمات الطلاب، وشارك تجربتك</p></div><span class="action-arrow">${
    ic("arrow")
  }</span></button><button class="action-card new-review add-new-doctor" id="new-review">${actionCardSurface(actionDecoration)}${homeIcon("add")}<div><h2>إضافة دكتور</h2><p>دكتور غير مضاف في الأقسام</p></div><span class="action-arrow">${
    ic("arrow")
  }</span></button><button type="button" class="action-card browse study-action" data-page="timetable">${actionCardSurface()}${homeIcon("plan")}<div><h2>جدولي الدراسي</h2><p>ارفع ملفك، رتّب مواعيدك، وشارك جدولك أو احفظه صورة وPDF</p></div><span class="action-arrow">${ic("arrow")}</span></button></section>${homeCourseCard()}<section class="stats"><div><span class="stat-icon">${ic('cap')}</span><div>${statNumber(configured ? (cloudCatalogue?.stats?.doctors ?? cloudCatalogue?.doctors.length ?? 0) : doctors.length === 4 ? 48 : doctors.length, '+')}<span>دكتور في انتظار اكتشافك</span></div></div><div><span class="stat-icon">${ic('star')}</span><div>${statNumber(configured ? (cloudCatalogue?.stats?.reviews || 0) : 1240 + reviews.length, '+')}<span>تجربة طلابية ملهمة</span></div></div><div><span class="stat-icon">${ic('users')}</span><div>${statNumber(configured ? (cloudCatalogue?.colleges.length || 0) : 850, configured ? '' : '+')}<span>${configured ? 'كلية في مِعيار' : 'طالب يصنعون الأثر'}</span></div></div><span class="demo-data">${configured ? 'إحصائيات جميع الجامعات · تقييمات منشورة فقط' : 'إحصاءات توضيحية'}</span></section><div id="home-doctors-slot">${topDoctorsSection()}</div>${universityRequestSection()}<section class="bottom-banner"><div class="banner-symbol">${
    ic("shield")
  }</div><div><h3>مساحة آمنة. آراء صادقة. أثر حقيقي.</h3><p>نحترم خصوصيتك، ونؤمن أن النقد البنّاء هو بداية التطوير.</p></div><button id="privacy">تعرّف على معاييرنا ${
    ic("arrow")
  }</button></section>`;
}
function onlyNajran() {
  const enabled = cloudCatalogue?.universities?.filter(university => university.enabled === true);
  return enabled?.length === 1 && enabled[0].name === 'جامعة نجران' ? enabled[0] : null;
}
async function selectNajranAutomatically() {
  const najran = onlyNajran();
  if (!najran || currentUniversityId() === najran.id) return;
  const generation = authGeneration;
  if (googleSession) {
    if (cloudMe?.status !== 'active') return;
    await api('university', {universityId:najran.id});
    if (generation === authGeneration) cloudMe = {...cloudMe, university_id:najran.id, major_id:null};
  } else {
    if (guestProfile?.status !== 'active') return;
    const profile = await api('guest.university', {universityId:najran.id});
    if (generation === authGeneration) guestProfile = profile;
  }
  scopeCatalogue();
}
function needsUniversity(){return Boolean(configured&&!onlyNajran()&&!(cloudMe?.isAdmin&&page==='admin')&&cloudStatus==='ready'&&(!currentUniversityId()||selectedUniversity()?.enabled!==true));}
function currentUniversityId() { return googleSession ? cloudMe?.university_id : guestProfile?.university_id; }
function selectedStudentMajor(){return studentMajors().find(m=>m.id===(googleSession?cloudMe?.major_id:guestProfile?.major_id));}
function studentAcademicScope(){const major=selectedStudentMajor();return {university:selectedUniversity()?.name,college:cloudCatalogue?.colleges.find(c=>c.id===major?.college_id)?.name,major:major?.name};}
function needsStudentMajor(){return configured&&!cloudBooting&&!signedOut&&cloudStatus==='ready'&&!needsUniversity()&&!cloudMe?.isAdmin&&!selectedStudentMajor()&&(googleSession?cloudMe?.status:guestProfile?.status)==='active';}
function openStudentMajor(){
 const owner=googleSession?.user.id||guestProfile?.id,university=currentUniversityId(),list=studentMajors(),required=needsStudentMajor();
 modal('اختر تخصصك',`<form id="student-major-form" ${required?'class="mandatory-major"':''}><p class="muted">حدد تخصصك في ${escapeHtml(selectedUniversity()?.name)} لتظهر مواد خطتك مباشرة عند التقييم.</p>${list.length?`<label>الكلية<select name="college" required><option value="">اختر كليتك</option>${cloudCatalogue.colleges.filter(c=>list.some(m=>m.college_id===c.id)).map(c=>`<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select></label><label>التخصص<select name="major" required disabled><option value="">اختر الكلية أولًا</option></select></label><p class="form-error" role="alert"></p><button type="submit" class="primary">حفظ ومتابعة ${ic('arrow')}</button>`:'<p>تخصصات جامعتك لم تُضف بعد. اطلب إضافة كليتك وتخصصك لنجهّز خطتك.</p><button type="button" class="primary" id="major-request-institution">طلب إضافة الكلية والتخصص</button>'}${onlyNajran()?'':'<button type="button" class="text-button" id="major-change-university">تغيير الجامعة</button>'}</form>`);
 const form=document.querySelector('#student-major-form');
 document.querySelector('.modal-backdrop').onclick=()=>{};
 if(required)document.querySelector('.close-modal')?.remove();
 form.querySelector('#major-change-university')?.addEventListener('click',()=>{document.body.classList.remove('modal-open');changeUniversityPage();});
 form.querySelector('#major-request-institution')?.addEventListener('click',()=>institutionRequestForm());
 if(!list.length)return;
 const college=form.elements.college,major=form.elements.major;
 college.onchange=()=>{major.disabled=!college.value;major.innerHTML='<option value="">اختر تخصصك</option>'+list.filter(m=>m.college_id===Number(college.value)).map(m=>`<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');};
 const existing=selectedStudentMajor();if(existing){college.value=existing.college_id;college.onchange();major.value=existing.id;}
 else if(college.options.length===2){college.value=college.options[1].value;college.onchange();}
 form.onsubmit=async event=>{
  event.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;form.querySelector('.form-error').textContent='';
  try{
   const majorId=Number(major.value);const data=await api(googleSession?'major':'guest.major',{majorId});
   if(owner!==(googleSession?.user.id||guestProfile?.id)||university!==currentUniversityId()||!form.isConnected)return;
   if(googleSession)cloudMe={...cloudMe,major_id:data.major_id};else guestProfile={...guestProfile,...data};
   if(studentProfile)studentProfile.major=selectedStudentMajor()?.name||'';
   courseAdvisor.select('','');document.body.classList.remove('modal-open');render();scheduleStudyPlans();toast('تم حفظ تخصصك.');
  }catch(error){if(form.isConnected)form.querySelector('.form-error').textContent=error.message;}finally{if(form.isConnected)button.disabled=false;}
 };
 (college.value?major:college).focus();
}
function selectedUniversity() {
  return onlyNajran() || cloudCatalogue?.universities?.find((university) => university.id === currentUniversityId());
}
function studentMajors() {
  const data = cloudCatalogue;
  if (!data) return [];
  const collegeIds = new Set(data.colleges.filter((college) => !selectedUniversity() || college.university_id === selectedUniversity().id).map((college) => college.id));
  return data.majors.filter((major) => collegeIds.has(major.college_id));
}
function scopeCatalogue() {
  if (!cloudCatalogue) return;
  const data = cloudCatalogue;
  const visibleColleges = data.colleges.filter((college) => !selectedUniversity() || college.university_id === selectedUniversity().id);
  const collegeIds = new Set(visibleColleges.map((college) => college.id));
  const majorIds = new Set(data.majors.filter((major) => collegeIds.has(major.college_id)).map((major) => major.id));
  colleges = [...new Set(visibleColleges.map((college) => college.name))];
  majors = [...new Set(data.majors.filter((major) => majorIds.has(major.id)).map((major) => major.name))];
  doctors = data.doctors.filter((doctor) => majorIds.has(doctor.major_id)).map((doctor) => ({ ...doctor, color: ["olive", "sand", "blue", "rose"][doctor.id % 4], initials: doctor.name.split(/\s+/).slice(0,2).map((word) => word[0]).join(" ") }));
  compareIds = compareIds.filter((id) => doctors.some((doctor) => doctor.id === id));
  if (!colleges.includes(activeCollege)) activeCollege = colleges[0] || "";
  if (!majors.includes(activeMajor)) activeMajor = "الكل";
}
function universitySelector(onSelected){return createUniversitySelector({catalogue:()=>cloudCatalogue,currentId:currentUniversityId,select:id=>chooseUniversity(id,onSelected),request:institutionRequestForm,modal,icon:ic,ready:()=>cloudStatus==='ready'});}
async function chooseUniversity(universityId,onSelected){
  if(googleSession){await api('university',{universityId});cloudMe={...cloudMe,university_id:universityId,major_id:cloudMe?.university_id===universityId?cloudMe?.major_id:null};}
  else{guestProfile=await ensureGuestSession();guestProfile=await api('guest.university',{universityId});}
  if(studentProfile)studentProfile.major=selectedStudentMajor()?.name||'';query='';activeMajor='الكل';savedOnly=false;collegeSelected=false;scopeCatalogue();setPage('home');document.body.classList.remove('modal-open');render();scheduleStudyPlans();refreshSavedUpdates();toast('تم اختيار '+selectedUniversity().name);if(onSelected)onSelected();
}
function renderUniversityLanding(){
  const selector=universitySelector();
  document.querySelector('#app').innerHTML=`<div class="university-entry"><div class="university-entry-bar"><a class="brand" href="#" aria-label="معيار">${logo}</a><div class="university-entry-actions">${cloudMe?.isAdmin?'<button type="button" class="secondary" id="entry-admin">لوحة الإدارة</button>':''}${googleSession?`<span>${escapeHtml(displayName().trim().split(/\s+/)[0])}${roleBadge(cloudMe,cloudCatalogue)}</span>`:'<button type="button" class="secondary" id="entry-google">دخول Google</button>'}<button type="button" class="icon-btn" id="entry-theme" aria-label="تبديل المظهر">${ic('moon')}</button></div></div><main class="university-entry-main">${page==='universities'&&(googleSession||selectedUniversity()?.enabled)?`<button type="button" class="page-close" id="university-entry-back">${ic('arrow')} رجوع</button>`:''}${cloudStatus==='ready'?'':connectionBanner()}${selector.content()}</main><div class="university-entry-legal"><span>مِعيار · من الطلاب، لأجل الطلاب</span><span><a href="${import.meta.env.BASE_URL}privacy.html">سياسة الخصوصية</a> · <a href="${import.meta.env.BASE_URL}terms.html">شروط الاستخدام</a></span></div></div><div id="modal-root"></div><div id="comparison-root"></div><div id="toast" role="status"></div>`;
  selector.bind();document.querySelector('#university-entry-back')?.addEventListener('click',previousPage);document.querySelector('#entry-admin')?.addEventListener('click',()=>{setPage('admin');render();});document.querySelector('#entry-google')?.addEventListener('click',openGoogleMessage);document.querySelector('#retry-cloud')?.addEventListener('click',loadCloud);
  document.querySelector('#entry-theme').onclick=event=>toggleAppearance(event.currentTarget);
}
function changeUniversityPage(){
  if (onlyNajran()) return;
  document.body.classList.remove('modal-open');
  setPage('universities');render();window.scrollTo({top:0});
}
function openUniversityChoice(required=false,onSelected){
  const selector=universitySelector(onSelected);modal('اختر جامعتك',selector.content());document.querySelector('.modal').classList.add('university-picker-modal');selector.bind();
  if(required){document.querySelector('.close-modal')?.remove();document.querySelector('.modal-backdrop').onclick=null;}
}
function universityRequestSection() {
  return `<section class="university-request panel"><div><span class="eyebrow">مِعيار يكبر بكم</span><h2>إضافة جامعة أو كلية جديدة</h2><p>جامعتك أو كليتك غير موجودة؟ أرسل لنا طلب إضافتها إلى مِعيار.</p></div><button type="button" class="primary" data-university-request>تعبئة طلب الإضافة ${ic("arrow")}</button></section>`;
}
function topDoctorsSection() {
  return `<section class="doctors-section top-doctors"><div class="section-heading"><div><span class="eyebrow">بناءً على تقييمات الطلاب المنشورة</span><h2 id="home-doctors-title">${query ? "نتائج البحث" : "أعلى الدكاترة تقييمًا"} <span class="small-star">✦</span></h2><p>${query ? "اكتشف الدكتور أو المادة التي تبحث عنها." : "الأعلى في متوسط التقييم، وعند التعادل نقدّم الأكثر تقييمات."}</p></div><div class="section-tools"><button class="text-button" data-page="ratings">عرض جميع التقييمات ${ic("arrow")}</button><div class="carousel-controls"><button class="carousel-control previous" id="doctors-previous" aria-label="الدكاترة السابقون" aria-controls="doctor-grid">${ic("arrow")}</button><button class="carousel-control" id="doctors-next" aria-label="الدكاترة التاليون" aria-controls="doctor-grid">${ic("arrow")}</button></div></div></div><div class="doctor-carousel" id="doctor-grid" role="region" aria-label="بطاقات الدكاترة" tabindex="0">${cards()}</div></section>`;
}
function syncHomeSearch() {
  if (page !== "home") return;
  const section = document.querySelector(".top-doctors");
  const search = document.querySelector(".search-block");
  const slot = document.querySelector("#home-doctors-slot");
  if (!section || !search || !slot) return;
  const searching = Boolean(query.trim());
  if (searching) search.after(section);
  else slot.append(section);
  section.classList.toggle("search-results", searching);
  section.querySelector("h2").textContent = searching ? "نتائج البحث" : "أعلى الدكاترة تقييمًا";
  section.querySelector(".eyebrow").textContent = searching ? "الدكاترة والمواد المطابقة لبحثك" : "بناءً على تقييمات الطلاب المنشورة";
  section.querySelector(".section-heading p").textContent = searching ? "اختر الدكتور لاستعراض تقييماته أو إضافة تجربتك." : "الأعلى في متوسط التقييم، وعند التعادل نقدّم الأكثر تقييمات.";
}
function listSection() {
  return `<section class="doctors-section directory-section"><div class="section-heading"><div><h2>دليل الدكاترة والتقييمات</h2><p>ابحث في جميع كليات الجامعة، أو اختر كلية لتصفّح تخصصاتها</p></div><button class="text-button" id="saved-filter">${savedOnly ? "عرض الجميع" : "المحفوظات"} ${ic("bookmark")}</button></div><div class="college-tabs" role="group" aria-label="الكليات">${colleges.map(college=>`<button class="college-tab ${!searchKey(query)&&college===activeCollege?'selected':''}" data-college="${escapeHtml(college)}" aria-pressed="${!searchKey(query)&&college===activeCollege}" aria-controls="doctor-grid"><span class="college-tab-icon">${ic('cap')}</span><span>${escapeHtml(college)}</span><small>${doctors.filter(d=>(d.college||'كلية الهندسة')===college).length.toLocaleString('en-US')} دكتور</small></button>`).join('')}</div><div class="directory-search"><label for="search">ابحث في جميع كليات الجامعة</label><div class="directory-search-field">${ic('search')}<input type="search" id="search" value="${escapeHtml(query)}" placeholder="اسم الدكتور أو المادة…" autocomplete="off" aria-controls="doctor-grid"><button type="button" class="icon-btn" id="clear-search" aria-label="مسح البحث" ${query?'':'hidden'}>${ic('close')}</button></div></div><div id="doctor-grid" class="directory-rows" aria-live="polite">${directoryRows()}</div></section>`;
}
function directoryRows() {
  const matches=filteredDoctors();
  const searching=Boolean(searchKey(query));
  const groups=(searching?colleges:[activeCollege]).flatMap(college=>majors.filter(name=>majorBelongs(name,college)).map(name=>({name,college,list:matches.filter(doctor=>doctor.major===name&&(doctor.college||'كلية الهندسة')===college)}))).filter(group=>!(searching||savedOnly)||group.list.length);
  if(!groups.length)return cards([]);
  return groups.map(({name,college,list},index)=>`<section class="directory-major" aria-labelledby="directory-major-${index}"><div class="directory-major-heading"><div><h3 id="directory-major-${index}">${escapeHtml(name)}</h3>${searching?`<small class="directory-college-label">${escapeHtml(college)}</small>`:''}<span class="muted">${list.length.toLocaleString('en-US')} دكتور</span></div><div class="carousel-controls"><button type="button" class="carousel-control previous" data-carousel-previous="major-doctors-${index}" aria-label="الدكاترة السابقون في ${escapeHtml(name)}" aria-controls="major-doctors-${index}">${ic('arrow')}</button><button type="button" class="carousel-control" data-carousel-next="major-doctors-${index}" aria-label="الدكاترة التاليون في ${escapeHtml(name)}" aria-controls="major-doctors-${index}">${ic('arrow')}</button></div></div><div class="doctor-carousel" id="major-doctors-${index}" role="region" aria-label="دكاترة ${escapeHtml(name)}" tabindex="0">${list.length?cards(list):'<p class="empty">لا يوجد دكاترة مضافون لهذا التخصص بعد.</p>'}</div></section>`).join('');
}
function selectCollege(college) {
  activeCollege = college;
  activeMajor = "الكل";
  collegeSelected = true;
  if(page==='ratings')query='';
  render();
}
function arrangeTimetableNavigation(){
  const nav=document.querySelector('aside nav'),item=nav?.querySelector('[data-page="timetable"]');
  const target=nav?.querySelector(matchMedia('(max-width:650px)').matches?'[data-page="saved"]':'[data-page="developer"]');
  if(!item||!target||item.nextElementSibling===target)return;
  const focused=document.activeElement===item;
  target.before(item);
  if(focused)item.focus({preventScroll:true});
}
function updateCarouselControls() {
  document.querySelectorAll('.doctor-carousel,.course-finder-track').forEach(track=>track.onscroll?.());
}
function bindCarousel() {
  document.querySelectorAll('.doctor-carousel').forEach(track=>{
    const next=document.querySelector(`[data-carousel-next="${track.id}"]`) || (track.id==='doctor-grid'?document.querySelector('#doctors-next'):null);
    const previous=document.querySelector(`[data-carousel-previous="${track.id}"]`) || (track.id==='doctor-grid'?document.querySelector('#doctors-previous'):null);
    const update=()=>{const offset=Math.abs(track.scrollLeft),maximum=Math.max(0,track.scrollWidth-track.clientWidth);if(previous)previous.disabled=offset<=2;if(next)next.disabled=offset>=maximum-2;};
    const move=direction=>{const card=track.querySelector('.doctor-card');if(!card)return;track.scrollBy({left:direction*(card.getBoundingClientRect().width+parseFloat(getComputedStyle(track).gap||0)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
    if(next)next.onclick=()=>move(-1);if(previous)previous.onclick=()=>move(1);
    track.onscroll=update;requestAnimationFrame(update);
  });
}
const searchKey=value=>String(value??'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').toLowerCase().replace(/\s+/g,' ').trim();
function filteredDoctors() {
  const needle=searchKey(query);
  return doctors.filter(d=>
    (page==='home'||page==='saved'||(page==='ratings'&&needle)||(d.college||'كلية الهندسة')===activeCollege)&&
    (!(savedOnly||page==='saved')||saved.includes(d.id))&&
    (!needle||[d.name,...d.subjects].some(value=>searchKey(value).includes(needle)))
  );
}
function cards(list) {
  let filtered = list ?? filteredDoctors();
  if (page === "home" && !query) {
    filtered = filtered.filter((doctor) => doctor.count > 0)
      .sort((a, b) => b.score - a.score || b.count - a.count || a.id - b.id)
      .slice(0, 10);
  }
  return filtered.length
    ? filtered.map((d) =>
      `<article class="doctor-card"><div class="card-top"><span class="avatar ${d.color}" aria-hidden="true">${
        ic("profile")
      }</span><div class="doctor-card-tools"><button type="button" class="icon-btn doctor-compare-icon ${compareIds.includes(d.id)?'is-compared':''}" data-compare="${d.id}" data-compare-icon="true" aria-pressed="${compareIds.includes(d.id)}" aria-label="${compareIds.includes(d.id)?'إزالة من المقارنة':'قارن الدكتور'}: ${escapeHtml(d.name)}" title="قارن الدكتور">${ic('compare')}<span>قارن الدكتور</span></button><button type="button" class="save-button ${saved.includes(d.id)?'is-saved':''}" data-save="${d.id}" aria-pressed="${saved.includes(d.id)}" aria-label="${saved.includes(d.id)?'إلغاء حفظ':'حفظ الدكتور'}: ${escapeHtml(d.name)}">${ic('bookmark')}</button></div></div><div class="doctor-name"><button data-doctor="${d.id}">${
        escapeHtml(d.name)
      }</button>${
        d.verified
          ? verifiedBadge
          : ""
      }${officeBadge(d)}</div><span class="major-label">${
        escapeHtml(d.major)
      }</span><div class="subject-tags">${
        d.subjects.map((s) => `<span>${escapeHtml(s)}</span>`).join("")
      }</div><div class="rating-row"><span class="rating-score">${d.score}<small>/100</small></span><div><span class="stars">${
        d.count
          ? "★".repeat(Math.round(d.score / 20)) +
            "☆".repeat(5 - Math.round(d.score / 20))
          : "—"
      }</span><small>${
        (configured
          ? d.count
          : d.count + reviews.filter((r) => r.doctor === d.id).length)
          .toLocaleString("en-US")
      } تقييمًا</small></div><span class="excellent" data-tier="${
        d.count ? labelScore(d.score) : "بدون تقييم"
      }">${
        d.count ? labelScore(d.score) : "بدون تقييم"
      }</span></div><div class="doctor-card-actions"><button type="button" class="primary doctor-reviews-button" data-doctor="${d.id}">${ic('book')} تقييمات الدكتور</button><button type="button" class="secondary doctor-rate" data-rate-doctor="${d.id}">${ic('plus')} أضف تقييم</button></div></article>`
    ).join("")
    : `<div class="empty">${page === 'saved' ? 'لم تحفظ أي دكتور بعد. اضغط علامة الحفظ على بطاقة الدكتور ليظهر هنا.' : selectedUniversity() && !colleges.length ? 'لم تُضف كليات جامعتك بعد. يمكنك تعبئة طلب الإضافة أو تغيير الجامعة من الزر أعلى الموقع.' : page === 'home' && !query ? 'ستظهر هنا أعلى تقييمات الدكاترة بعد نشر أول تقييمات الطلاب.' : 'لم نجد نتائج مطابقة. جرّب اسمًا آخر.'}${page!=='saved'&&query?'<section class="missing-course-doctor"><h3>ألم تجد دكتور المادة؟</h3><button type="button" class="primary" data-request-doctor>أضف الدكتور الآن</button></section>':''}</div>`;
}
function ratings() {
  return `${connectionBanner()}<div class="directory-actions" role="group" aria-label="إجراءات دليل الدكاترة" tabindex="0"><button class="secondary" data-add-doctor>${ic("plus")} إضافة دكتور</button><button class="secondary" id="my-requests-page">${ic("bell")} متابعة طلباتي</button><button class="secondary" id="my-reviews-page">${ic("star")} تقييماتي وطلبات التعديل</button></div>${listSection()}`;
}
function savedPage() {
  return `${connectionBanner()}<div class="page-title"><div class="eyebrow">اختياراتك في مكان واحد</div><h1>المحفوظات</h1><p>الدكاترة الذين حفظتهم للرجوع إليهم لاحقًا.</p></div><section class="doctors-section"><div class="doctor-carousel" id="doctor-grid" role="region" aria-label="الدكاترة المحفوظون" tabindex="0">${cards()}</div></section>`;
}
function developer() {
  return `<div class="page-title"><div class="eyebrow">خلف كل تجربة، فكرة</div><h1>مِعيار لاختيارك القادم</h1><p>منصة سعودية تجعل تجارب الطلاب دليلًا لاختيارات أفضل.</p></div><section class="developer-card"><div class="brand">${logo}</div><h2>من الطلاب، من أجل الطلاب.</h2><p>مِعيار مساحة لتبادل التجارب الجامعية باحترام وشفافية. نبدأ بكلية الهندسة، ونتطلع لأن نرافق كل طالب في رحلته.</p><div class="dev-badges"><span>${
    ic("shield")
  } خصوصيتك أولًا</span><span>${ic("heart")} تجربة عربية</span></div><p class="muted">نؤمن أن التجربة تستحق أن تُشارك. يساعدك مِعيار على مقارنة تجارب زملائك في الشرح والتعامل والمساعدة بالدرجات، لتختار ما يناسبك. شارك رأيك بموضوعية واحترام؛ فقد تكون تجربتك سببًا في اختيار أفضل لطالب آخر.</p><button class="primary" id="share-platform">${
    ic("share")
  } شارك مِعيار</button><button class="university-request-button secondary" data-university-request>${ic("cap")} أضف جامعتك أو كليتك لمِعيار ${ic("arrow")}</button></section>`;
}
function admin() {
  if (configured) return cloudAdmin();
  if (!demoAdmin) return '<div class="empty">هذه الصفحة مخصّصة للأدمن.</div>';
  return `<div class="page-title"><div class="eyebrow">إدارة تجريبية محلية</div><h1>لوحة تحكم مِعيار</h1><p>للتجربة فقط. يلزم التحقق من هوية الأدمن على الخادم قبل الإطلاق.</p></div><div class="admin-grid"><section class="panel"><h2>الكليات والتخصصات</h2><form id="add-college"><label>إضافة كلية<input name="name" required placeholder="اسم الكلية"></label><button class="primary">إضافة</button></form>${
    colleges.map((c, i) =>
      `<div class="admin-row">${
        escapeHtml(c)
      }<button data-delete-college="${i}" class="danger">حذف</button></div>`
    ).join("")
  }<form id="add-major"><label>إضافة تخصص<select name="college">${
    colleges.map((c) => `<option>${escapeHtml(c)}</option>`).join("")
  }</select><input name="name" required placeholder="اسم التخصص"></label><button class="primary">إضافة</button></form>${
    majors.map((m, i) =>
      `<div class="admin-row">${
        escapeHtml(m)
      }<button data-delete-major="${i}" class="danger">حذف</button></div>`
    ).join("")
  }</section><section class="panel"><h2>إدارة الدكاترة</h2><button class="primary" id="add-doctor">${
    ic("plus")
  } إضافة دكتور</button>${bulkDoctorForm()}${
    doctors.map((d) =>
      `<div class="admin-row"><span>${
        escapeHtml(d.name)
      }</span><div><button data-verify="${d.id}">${
        d.verified ? "إلغاء التوثيق" : "توثيق"
      }</button><button data-delete-doctor="${d.id}" class="danger">حذف</button></div></div>`
    ).join("")
  }<h2>طلبات إضافة الدكاترة</h2>${
    requests.length
      ? requests.map((r, i) =>
        `<div class="admin-row"><span>${escapeHtml(r.name)}<small>${
          escapeHtml(r.major)
        }</small></span><div><button data-approve="${i}">قبول</button><button data-reject="${i}" class="danger">رفض</button></div></div>`
      ).join("")
      : '<p class="muted">لا توجد طلبات معلّقة.</p>'
  }</section><section class="panel"><h2>إدارة المستخدمين</h2><form id="user-action"><label>معرّف الطالب<input name="user" required placeholder="معرّف الحساب"></label><label>الإجراء<select name="action"><option>حظر</option><option>تقييد</option><option>فك الحظر أو التقييد</option></select></label><button class="primary">تطبيق تجريبي</button></form><p class="muted">تُحفظ الحالة محليًا للعرض؛ لا تمنع وصول مستخدم حقيقي.</p></section></div>`;
}
function bulkDoctorForm() {
  const options = configured
    ? (cloudCatalogue?.majors || []).map((m) => `<option value="${m.id}">${escapeHtml(m.name)} · ${escapeHtml(cloudCatalogue.colleges.find((c) => c.id === m.college_id)?.name || "")} · ${escapeHtml(cloudCatalogue.universities?.find((u) => u.id === cloudCatalogue.colleges.find((c) => c.id === m.college_id)?.university_id)?.name || "")}</option>`).join("")
    : majors.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("");
  return `<form id="bulk-doctors" class="bulk-doctors"><h3>إضافة دكاترة دفعة واحدة</h3><p class="muted">اختر التخصص واكتب الاسم الثلاثي مع المسمى الذي تريده في سطر مستقل. يُضافون بدون تقييمات.</p><label>الكلية والتخصص<select name="major" required>${options}</select></label><label>أسماء الدكاترة<textarea name="names" rows="6" maxlength="10100" required aria-describedby="bulk-names-help bulk-doctors-result" placeholder="د. أحمد محمد العتيبي&#10;م. خالد عبدالله الحربي"></textarea></label><small id="bulk-names-help">حتى 100 اسم في الدفعة، كل اسم بين 8 و100 حرف. تُستبعد الأسماء المكررة في التخصص.</small><p id="bulk-doctors-result" class="bulk-result" role="status" aria-live="polite"></p><button class="primary" type="submit">${ic("plus")} إضافة الدفعة</button></form>`;
}
function bindBulkDoctors() {
  const form = document.querySelector("#bulk-doctors");
  if (!form) return;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (configured ? !cloudMe?.isAdmin : !demoAdmin) return;
    const major = form.elements.major.value;
    if (form.querySelector('[type=submit]').disabled) return;
    const input = form.elements.names, batch = parseDoctorBatch(input.value), names = batch.names;
    const status = form.querySelector(".bulk-result");
    input.removeAttribute('aria-invalid');
    if (batch.message || batch.issues.length) {
      input.setAttribute('aria-invalid', 'true');
      status.textContent = [batch.message, ...batch.issues.slice(0, 10).map(row => `السطر ${row.line}: «${row.name}» — ${row.reason}`), batch.issues.length > 10 ? `و${batch.issues.length - 10} أسطر أخرى تحتاج تصحيحًا.` : '', 'لم تتم إضافة أي اسم؛ صحّح القائمة ثم أعد الإرسال.'].filter(Boolean).join('\n');
      input.focus();
      if (batch.first) input.setSelectionRange(batch.first.start, batch.first.end);
      return;
    }
    const majorName = configured ? cloudCatalogue.majors.find((m) => m.id === Number(major))?.name : major;
    const majorCollege = configured ? cloudCatalogue.colleges.find((c) => c.id === cloudCatalogue.majors.find((m) => m.id === Number(major))?.college_id)?.name : majorColleges[major];
    const existing = new Set((configured ? cloudCatalogue.doctors.filter((d) => d.major_id === Number(major)) : doctors.filter((d) => d.major === majorName && d.college === majorCollege)).map((d) => d.name.trim().replace(/\s+/g, " ")));
    const pending = names.filter((n) => !existing.has(n));
    const controls = [...form.querySelectorAll("input,select,textarea,button")];
    controls.forEach((el) => el.disabled = true);
    let added = 0;
    let failure = "";
    for (const name of pending) {
      status.textContent = `جارٍ الإضافة… ${added} / ${pending.length}`;
      try {
        if (configured) await api("admin", { operation: "doctor.add", name, majorId: Number(major) });
        else doctors.push({ id: Date.now() + added, name, college: majorCollege, major, subjects: [], score: 0, count: 0, color: "blue", initials: name.slice(0, 2), verified: false, quote: "لم تُضف تجارب بعد." });
        added++;
      } catch (error) { failure = error.message; break; }
    }
    form.elements.names.value = pending.slice(added).join("\n");
    if (configured) { try { await refreshCloudCatalogue(); } catch {} }
    else persist();
    controls.forEach((el) => el.disabled = false);
    status.textContent = `تمت إضافة ${added} دكتور بدون تقييمات. تم تجاوز ${names.length - pending.length} اسم موجود مسبقًا.${failure ? ` توقفت الإضافة: ${failure}. الأسماء المتبقية محفوظة لإعادة المحاولة.` : ""}`;
  };
}
function escapeHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]),
  );
}
function toast(s) {
  const el = document.querySelector("#toast");
  el.textContent = s;
  el.classList.add("visible");
  setTimeout(() => el.classList.remove("visible"), 3200);
}
let modalTrigger = null;
function modal(title, body) {
  const opening = !document.querySelector(".modal-backdrop");
  if (opening) modalTrigger = document.activeElement;
  document.querySelector("#modal-root").innerHTML =
    `<div class="modal-backdrop"><section class="modal${opening ? " dialog-entering" : ""}" role="dialog" aria-modal="true" aria-label="${title}"><div class="modal-heading"><div><h2>${title}</h2></div><button class="icon-btn close-modal" aria-label="إغلاق">${
      ic("close")
    }</button></div>${body}</section></div>`;
  document.body.classList.add("modal-open");
  document.querySelectorAll("#app > aside,#app > .main-wrap").forEach((el) => el.inert = true);
  document.querySelector(".modal").addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const elements = [...event.currentTarget.querySelectorAll("button,input,select,textarea,a[href],[tabindex='0']")].filter((el) => !el.disabled && el.getClientRects().length);
    const first = elements[0], last = elements.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  document.querySelector(".close-modal").onclick = closeModal;
  document.querySelector(".modal-backdrop").onclick = (e) => {
    if (e.target.classList.contains("modal-backdrop") && !e.currentTarget.querySelector("#review-form,#edit-review-form,.pledge-copy")) closeModal();
  };
  document.querySelector(".modal input,.modal button")?.focus();
}
function closeModal() {
  const backdrop = document.querySelector(".modal-backdrop");
  if (!backdrop || backdrop.querySelector(".mandatory-university,.mandatory-major")) return;
  backdrop.remove();
  document.body.classList.remove("modal-open");
  document.querySelectorAll("#app > aside,#app > .main-wrap").forEach((el) => el.inert = false);
  modalTrigger?.focus();
  modalTrigger = null;
  if (page === "review") previousPage();
  if (needsStudentMajor()) openStudentMajor();
}
function scoreColor(value) {
  return value < 50
    ? "#dc655c"
    : value <= 65
    ? "#d2a145"
    : value <= 80
    ? "#7d9748"
    : value <= 89
    ? "#4c916d"
    : "#22835e";
}
function labelScore(v) {
  return v < 50
    ? "سيئ"
    : v <= 65
    ? "مقبول"
    : v <= 80
    ? "جيد"
    : v <= 89
    ? "جيد جدًا"
    : "ممتاز";
}
let reviewOpening = null;
async function reviewForm(id, pledged = false, studySelection = null, reviewedSubjects = []) {
  const dialog=document.querySelector('.modal-backdrop'),owner=googleSession?.user.id||'guest';
  if(reviewOpening&&reviewOpening.page===page&&reviewOpening.dialog===dialog&&reviewOpening.id===id&&reviewOpening.owner===owner)return reviewOpening.promise;
  const request={page,dialog,id,owner};
  reviewOpening=request;
  request.promise=openReviewForm(id,pledged,studySelection,reviewedSubjects,request);
  try{return await request.promise;}finally{if(reviewOpening===request)reviewOpening=null;}
}
async function openReviewForm(id, pledged = false, studySelection = null, reviewedSubjects = [], request) {
  if(needsStudentMajor()){openStudentMajor();return;}
  const addingDoctor=id==null;
  const sourcePage=page,sourceDialog=document.querySelector('.modal-backdrop');
  const stillCurrent=()=>reviewOpening===request&&page===sourcePage&&document.querySelector('.modal-backdrop')===sourceDialog;
  if(configured&&cloudStatus==='loading'){
    toast('انتظر اكتمال تحميل المنصة، أو أعد المحاولة.');
    return;
  }
  if(configured){
    if(googleSession){if(!requireCloudAccount(()=>reviewForm(id,false,studySelection)))return;}
    else {
      try{if(!pledged || !guestProfile){const profile=await ensureGuestSession();if(!stillCurrent())return;guestProfile=profile;}await selectNajranAutomatically();if(!stillCurrent())return;scopeCatalogue();}
      catch(error){if(!stillCurrent())return;modal("تعذّر بدء التقييم",`<p role="alert">${escapeHtml(error.message)}</p><button class="primary" id="retry-guest-review">إعادة المحاولة</button>`);document.querySelector('#retry-guest-review').onclick=()=>reviewForm(id,false,studySelection);return;}
      if(!guestProfile.university_id && !onlyNajran()){openUniversityChoice(true,()=>reviewForm(id,false,studySelection));return;}
      if(guestProfile.status!=='active'){toast('جلسة الزائر مقيّدة عن إضافة التقييمات.');return;}
    }
  }
  if(configured&&id!=null&&!pledged){
    const owner=googleSession?.user.id||guestProfile?.id;
    try{
      const eligibility=await api(googleSession?'review.eligibility':'guest.review.eligibility',{doctor:id,...(studySelection?.course?{subject:studySelection.course.name}:{})});
      if(!stillCurrent()||owner!==(googleSession?.user.id||guestProfile?.id))return;
      reviewedSubjects=eligibility.reviewedSubjects||[];
      if(eligibility.eligible===false){
        modal('تقييمك موجود بالفعل',`<p>سبق أن أرسلت تقييمًا لهذا الدكتور في هذه المادة${eligibility.status==='pending'?'، وهو الآن قيد المراجعة':''}. يمكنك تقييمه في مادة أخرى. تقييم المادة نفسها مشترك بين خطة التخرج وقسم التقييمات، ويحتاج طلب تعديل.</p>${eligibility.canEdit?'<button class="primary" id="existing-review-edit">عرض تقييمي وطلب تعديله</button>':''}<button class="secondary" id="existing-review-ratings">الانتقال إلى التقييمات</button>`);
        document.querySelector('#existing-review-edit')?.addEventListener('click',()=>myReviews(id));
        document.querySelector('#existing-review-ratings').onclick=()=>{closeModal();setPage('ratings');render();};
        return;
      }
    }catch(error){if(!stillCurrent())return;modal('تعذّر التحقق من التقييم',`<p role="alert">${escapeHtml(error.message)}</p><button class="primary" id="retry-review-check">إعادة المحاولة</button>`);document.querySelector('#retry-review-check').onclick=()=>reviewForm(id,false,studySelection);return;}
  }
  if(addingDoctor&&configured&&!studentMajors().length){modal('إضافة دكتور','<p>لم تُضف تخصصات جامعتك بعد.</p><button type="button" class="primary" id="request-missing-institution">طلب إضافة كلية أو تخصص</button>');document.querySelector('#request-missing-institution').onclick=institutionRequestForm;return;}
  if(!addingDoctor&&!pledged){reviewPledge(()=>reviewForm(id,true,studySelection,reviewedSubjects));return;}
  const selectedDoctor = doctors.find((d) => d.id === id);
  const reviewCollege = selectedDoctor?.college || activeCollege || colleges[0];
  modal(
    addingDoctor ? "إضافة دكتور" : "شارك تجربتك",
    `<p class="muted">${addingDoctor?"أضف الدكتور إلى دليل جامعتك. التقييم اختياري، وتُراجع الإضافة قبل نشرها.":"تقييمك يساعد طالبًا آخر على اتخاذ القرار المناسب."}</p><form id="review-form"><div class="form-grid" ${addingDoctor?'':'hidden'}><label>الكلية<select name="college" required>${
      colleges.map((c) =>
        `<option ${c === reviewCollege ? "selected" : ""}>${
          escapeHtml(c)
        }</option>`
      ).join("")
    }</select></label><label>التخصص<select name="major" id="review-major" required>${
      majors.filter((m) => majorBelongs(m, reviewCollege)).map((m) =>
        `<option ${
          doctors.find((d) => d.id === id)?.major === m
            ? "selected"
            : ""
        }>${escapeHtml(m)}</option>`
      ).join("")
    }</select></label></div><label>اسم الدكتور الثلاثي<input name="doctor" list="doctor-names" required minlength="8" maxlength="100" placeholder="مثال: أحمد محمد العتيبي" value="${
      escapeHtml(doctors.find((d) => d.id === id)?.name || studySelection?.name || "")
    }"><datalist id="doctor-names">${
      doctors.map((d) => `<option>${escapeHtml(d.name)}</option>`).join("")
    }</datalist></label>${addingDoctor?'<label class="doctor-review-choice"><input type="checkbox" name="includeReview" aria-controls="doctor-rating-fields" aria-expanded="false"><span>هل تود إضافة تقييم للدكتور؟<small>اختياري؛ اتركه فارغًا لإضافة الدكتور دون تقييم.</small></span></label>':''}<fieldset class="doctor-rating-fields" id="doctor-rating-fields" ${addingDoctor?'hidden disabled':''}><legend>تفاصيل التقييم</legend><div class="form-grid"><label>المادة<input name="subject" required placeholder="اسم المادة"></label><label>درجتك في المادة (إلزامي)<input name="grade" type="number" min="0" max="100" step="1" required placeholder="من 100"></label></div><div class="privacy-note" id="review-grade-notice">${
      ic("shield")
    } ستُنشر درجتك في المادة مع تقييمك دون اسمك.<small>بإرسال التقييم، تقرّ بأن درجتك ستكون ظاهرة للطلاب بعد اعتماد التقييم. لا يُنشر اسمك أو بريدك أو معرّف حسابك.</small></div><div class="sliders">${
      ["الشرح", "التعامل", "المساعدة بالدرجات"].map((t, i) =>
        `<label class="slider-label"><span>${t}<output id="out-${i}">80 <small>جيد</small></output></span><input type="range" name="score${i}" min="0" max="100" value="80" aria-valuetext="80 من 100، جيد" data-range="${i}" style="--range-color:${
          scoreColor(80)
        }"><span class="range-labels"><small>0 · سيئ</small><small>100 · ممتاز</small></span></label>`
      ).join("")
    }</div>${ratingTagPicker()}<label>تعليقك عن الدكتور (اختياري)<textarea name="comment" rows="3" maxlength="600" placeholder="كيف كانت تجربتك؟ شارك رأيك بموضوعية واحترام…"></textarea></label><small class="muted">نرحّب بالنقد البنّاء. تُرفض العبارات المسيئة، ولا تُنشر معلومات شخصية.</small></fieldset><div class="form-error" role="alert"></div><button type="submit" class="primary submit-review">${
      ic("plus")
    } <span>${addingDoctor?"إرسال طلب إضافة الدكتور":"إرسال التقييم"}</span></button><p class="local-note">${
      addingDoctor ? "تصل بيانات الدكتور للإدارة للمراجعة. إذا أضفت تقييمًا، يخضع للمراجعة أيضًا ويظهر ضمن التقييمات بعد الموافقة." : configured
        ? (googleSession ? "يُرسل تقييمك للمراجعة قبل النشر. تقييم واحد لكل دكتور في المادة نفسها من جميع أقسام المنصة. يمكنك تقييمه في مواد أخرى." : "يمكنك التقييم كزائر دون Google. يرتبط التقييم بجلسة هذا المتصفح ويُرسل للمراجعة قبل النشر. يمكنك تقييم الدكتور في أكثر من مادة، بتقييم واحد لكل مادة.")
        : "نسخة تجريبية: يُحفظ تقييمك على هذا الجهاز فقط. الدكتور الجديد يُرسل للمراجعة المحلية."
    }</p></form>`,
  );
  bindRatingTags(document.querySelector("#review-form"));
  document.querySelector("#review-form [name=college]").addEventListener(
    "change",
    (e) => {
      document.querySelector("#review-major").innerHTML = majors.filter((m) =>
        majorBelongs(m, e.target.value)
      ).map((m) => `<option>${escapeHtml(m)}</option>`).join("");
    },
  );
  const formForCourseChoices=document.querySelector('#review-form');
  let courseChoices=null,reviewSubjectsLoading=false;
  const attachCourseChoices=()=>courseChoices=studyPlanner.attachReview(formForCourseChoices,{
    university:selectedUniversity()?.name||(!configured?'جامعة نجران':''),
    college:selectedDoctor?undefined:studySelection?.plan?.college,
    major:!selectedDoctor&&studySelection?.plan ? majors.find(name=>[studySelection.plan.major,...(studySelection.plan.majorAliases||[])].includes(name)) : undefined,
    courseId:studySelection?.course?.id,
    studentOnly:configured,
    reviewedSubjects,allowCustom:reviewUpdatesReady(),optional:false,checkingSubjects:reviewSubjectsLoading,onEdit:()=>myReviews(selectedDoctor?.id||matchedDoctor()?.id),
  });
  // Keep the page and doctor draft mounted while loading the student's plan;
  // rating submission waits for its official course choices.
  if (!configured || cloudPlansReady) attachCourseChoices();
  else {
    const ratingFields=formForCourseChoices.querySelector('#doctor-rating-fields'),pending=document.createElement('p');pending.className='review-plan-loading muted';pending.setAttribute('role','status');pending.textContent='جارٍ تحميل مواد تخصصك…';ratingFields.before(pending);ratingFields.disabled=true;
    const load=()=>{pending.textContent='جارٍ تحميل مواد تخصصك…';(cloudPlansPending||refreshCloudStudyPlans()).then(()=>{if(formForCourseChoices.isConnected&&cloudPlansReady){attachCourseChoices();ratingFields.disabled=addingDoctor&&!formForCourseChoices.elements.includeReview.checked;pending.remove();}}).catch(()=>{if(!pending.isConnected)return;pending.textContent='تعذّر تحميل مواد تخصصك. ';const retry=document.createElement('button');retry.type='button';retry.className='text-button';retry.textContent='إعادة المحاولة';retry.onclick=load;pending.append(retry);});};load();
  }
  const matchedDoctor=()=>doctors.find(d=>d.name===formForCourseChoices.elements.doctor.value.trim()&&d.major===formForCourseChoices.elements.major.value&&(d.college||'كلية الهندسة')===formForCourseChoices.elements.college.value);
  if(!selectedDoctor&&configured){
    let requestVersion=0,timer;
    const refreshReviewed=()=>{
      clearTimeout(timer);const version=++requestVersion,doctor=matchedDoctor(),owner=googleSession?.user.id||guestProfile?.id;
      reviewedSubjects=[];reviewSubjectsLoading=false;courseChoices?.setLoading(false);courseChoices?.setReviewedSubjects([]);
      if(!doctor)return;
      reviewSubjectsLoading=true;courseChoices?.setLoading(true);
      timer=setTimeout(async()=>{
        try{
          const state=await api(googleSession?'review.eligibility':'guest.review.eligibility',{doctor:doctor.id});
          if(version!==requestVersion||owner!==(googleSession?.user.id||guestProfile?.id))return;
          reviewedSubjects=state.reviewedSubjects||[];courseChoices?.setReviewedSubjects(reviewedSubjects);
        }catch{}finally{if(version===requestVersion){reviewSubjectsLoading=false;courseChoices?.setLoading(false);}}
      },180);
    };
    for(const name of ['doctor','college','major'])formForCourseChoices.elements[name].addEventListener(name==='doctor'?'input':'change',refreshReviewed);
    refreshReviewed();
  }
  if(selectedDoctor){
    const form=document.querySelector('#review-form');
    form.elements.doctor.readOnly=true;
    for(const name of ['college','major']){
      const select=form.querySelector(`[name=${name}]`),input=document.createElement('input');
      input.type='hidden';input.name=name;input.value=select.value;
      select.disabled=true;form.append(input);
    }
  }
  document.querySelectorAll("[data-range]").forEach((el) =>
    el.oninput = () => {
      const v = +el.value;
      el.style.setProperty("--range-color", scoreColor(v));
      el.setAttribute("aria-valuetext", `${v} من 100، ${labelScore(v)}`);
      document.querySelector("#out-" + el.dataset.range).innerHTML = `${
        v.toLocaleString("en-US")
      } <small>${labelScore(v)}</small>`;
    }
  );
  if(addingDoctor){
    const form=document.querySelector('#review-form'),choice=form.elements.includeReview,fields=form.querySelector('#doctor-rating-fields'),submitLabel=form.querySelector('.submit-review span');
    let accepted=false;
    const sync=()=>{fields.hidden=!choice.checked;fields.disabled=!choice.checked||configured&&!cloudPlansReady;choice.setAttribute('aria-expanded',String(choice.checked));submitLabel.textContent=choice.checked?'إرسال الدكتور والتقييم':'إرسال طلب إضافة الدكتور';form.querySelector('.form-error').textContent='';};
    choice.onchange=()=>{
      if(!choice.checked||accepted){sync();return;}
      const draft=document.querySelector('.modal-backdrop');
      const restore=agree=>{document.querySelector('#modal-root').replaceChildren(draft);accepted=agree;choice.checked=agree;sync();choice.focus();};
      reviewPledge(()=>restore(true),()=>restore(false));
    };
    sync();
  }
  document.querySelector("#review-form").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target),name = f.get("doctor").trim();
    const includeReview=!addingDoctor||f.get('includeReview')==='on';
    if(includeReview&&configured&&!cloudPlansReady){e.target.querySelector('.form-error').textContent='انتظر تحميل مواد تخصصك أو أعد المحاولة.';return;}
    const customCourse=f.get('courseId')==='__other__',subject=String(f.get('subject')||'').trim(),officialCourse=f.get('courseId')&&!customCourse?f.get('courseId'):null;
    if(includeReview&&!subject){e.target.querySelector('.form-error').textContent=customCourse?'اكتب اسم المادة غير الموجودة بالقائمة.':'اختر المادة من القائمة أو أضف اسم مادة غير موجودة.';return;}
    if(!includeReview){
      if(name.split(/\s+/).length<3){e.target.querySelector('.form-error').textContent='يرجى كتابة اسم الدكتور الثلاثي.';return;}
      if(configured){
        const college=cloudCatalogue.colleges.find(c=>c.university_id===currentUniversityId()&&c.name===f.get('college'));
        const major=studentMajors().find(m=>m.college_id===college?.id&&m.name===f.get('major'));
        if(!major){e.target.querySelector('.form-error').textContent='اختر كلية الدكتور وتخصصه.';return;}
        await submitCommunityForm(e.target,googleSession?'doctor.request':'guest.doctor.request',{name,majorId:major.id,...(studySelection?.course?{courseId:studySelection.course.id}:{})},'وصل طلب إضافة الدكتور إلى الإدارة دون إنشاء أي تقييم.');
      }else{
        requests.push({name,college:f.get('college'),major:f.get('major'),withoutReview:true});persist();modal('تم استلام طلبك','<p>حُفظ طلب إضافة الدكتور للمراجعة التجريبية على هذا الجهاز دون تقييم.</p>');
      }
      return;
    }
    const gradeValue=String(f.get('grade')??'').trim(),grade=Number(gradeValue);
    if(!gradeValue||!Number.isInteger(grade)||grade<0||grade>100){e.target.querySelector('.form-error').textContent='أدخل درجتك في المادة من 0 إلى 100 قبل إرسال التقييم.';return;}
    const comment=f.get('comment').trim();
    let error = "";
    if (name.split(/\s+/).length < 3) error = "يرجى كتابة اسم الدكتور الثلاثي.";
    if (/(غبي|حمار|كلب|حقير|تافه|لعنة|fuck|shit)/i.test(comment)) {
      error = "يرجى تعديل التعليق وإزالة الكلمات المسيئة.";
    }
    if (error) {
      document.querySelector(".form-error").textContent = error;
      return;
    }
    const scores = [0, 1, 2].map((i) => +f.get("score" + i));
    let d = selectedDoctor || doctors.find(x=>x.name===name&&x.major===f.get('major')&&(x.college||'كلية الهندسة')===f.get('college'));
    const data = {
      doctor: d?.id,
      ...(selectedDoctor ? {existingDoctorId:selectedDoctor.id} : {}),
      name,
      major: f.get("major"),
      college: f.get("college"),
      subject,
      comment,
      scores,
      date: new Date().toISOString(),
      grade,
      tags: chosenRatingTags(e.target),
      pledged: true,
      publishGrade: true,
      ...(officialCourse ? {courseId:officialCourse} : {}),
    };
    if (configured) {
      const button = e.target.querySelector(".submit-review");
      button.disabled = true;
      try {
        if(d){
          const eligibility=await api(googleSession?'review.eligibility':'guest.review.eligibility',{doctor:d.id,subject:data.subject||'بدون مادة'});
          if(!e.target.isConnected)return;
          if(eligibility.eligible===false){
            const box=e.target.querySelector('.form-error');
            box.innerHTML='سبق أن قيّمت هذا الدكتور في المادة نفسها. اختر مادة أخرى أو اطلب تعديل تقييمك.'+(eligibility.canEdit?'<button type="button" class="secondary" id="duplicate-review-edit">طلب تعديل تقييمي</button>':'');
            box.querySelector('#duplicate-review-edit')?.addEventListener('click',()=>myReviews(d.id));
            return;
          }
        }
        await api(googleSession ? "submit" : "guest.submit", data);
        if(e.target.isConnected)reviewSubmitted();
      } catch (error) {
        const el = e.target.isConnected?e.target.querySelector(".form-error"):null;
        if (el) el.textContent = error.message;
      } finally {
        button.disabled = false;
      }
      return;
    }
    if (d) {
      reviews.push(data);
      if (!d.subjects.includes(data.subject)) d.subjects.push(data.subject);
      d.score = Math.round(
        (d.score * d.count + scores.reduce((a, b) => a + b) / 3) /
          (d.count + 1),
      );
    } else {requests.push({
        ...data,
        score: Math.round(scores.reduce((a, b) => a + b) / 3),
      });}
    persist();
    closeModal();
    setTimeout(() => {
      render();
      toast(
        d
          ? "شكرًا! تم حفظ تجربتك على هذا الجهاز."
          : "تم إرسال طلب إضافة الدكتور للمراجعة التجريبية.",
      );
    }, 200);
  };
}
async function detail(id) {
  if (configured) {
    await cloudDoctorDetail(id);
    return;
  }
  const d = doctors.find((x) => x.id === id);
  const rr = reviews.filter((r) => r.doctor === id);
  modal(
    "تقييمات الدكتور",
    `<div class="detail-person"><span class="avatar ${d.color}" aria-hidden="true">${
      ic("profile")
    }</span><div><h2>${escapeHtml(d.name)} ${
      d.verified ? verifiedBadge : ""
    }</h2><p>${
      escapeHtml(d.major)
    }</p></div><strong>${d.score}<small>/100</small></strong></div><div class="detail-scores">${
      ["الشرح", "التعامل", "المساعدة بالدرجات"].map((s, i) =>
        `<div><span>${escapeHtml(s)}</span><div><i style="width:${
          d.score - i * 3
        }%"></i></div><b>${d.score - i * 3}</b></div>`
      ).join("")
    }</div><h3>ماذا يقول الطلاب؟</h3><div class="review-comment"><span class="stars">★★★★★</span><p>«${
      escapeHtml(d.quote)
    }»</p><small>طالب مجهول · تقييم توضيحي</small></div>${
      rr.map((r) =>
        `<div class="review-comment"><b>${escapeHtml(r.subject)}</b><p>${
          escapeHtml(r.comment)
        }</p>${publicReviewGrade(r)}<small>طالب مجهول · ${
          reviewDate(r.date)
        }</small></div>`
      ).join("")
    }<div class="detail-actions"><button class="primary" id="detail-rate">${
      ic("plus")
    } أضف تجربتك</button><button class="secondary" id="share-doctor">${
      ic("share")
    } مشاركة</button><button class="secondary" id="save-detail">${
      ic("bookmark")
    } ${saved.includes(id) ? "محفوظ" : "حفظ"}</button></div>`,
  );
  document.querySelector("#detail-rate").onclick = () => reviewForm(id);
  document.querySelector("#save-detail").onclick = () => {
    toggleSave(id);
    document.querySelector("#save-detail").innerHTML = ic("bookmark") +
      (saved.includes(id) ? "محفوظ" : "حفظ");
  };
  document.querySelector("#share-doctor").onclick = () =>
    share(`تعرّف على تقييمات ${d.name} في مِعيار`, id);
}
function toggleSave(id) {
  const adding = !saved.includes(id);
  const times = bookmarkTimes();
  if (adding) times[id] = new Date().toISOString();
  else delete times[id];
  storage.setItem(bookmarkKey(), JSON.stringify(times));
  saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
  persist();
  refreshSavedUpdates();
  document.querySelectorAll(`[data-save="${id}"]`).forEach(b=>{b.classList.toggle('is-saved',saved.includes(id));b.setAttribute('aria-pressed',String(saved.includes(id)));b.setAttribute('aria-label',`${saved.includes(id)?'إلغاء حفظ':'حفظ الدكتور'}: ${doctors.find(d=>d.id===id)?.name||''}`);});
  if (page === "saved") {
    document.querySelector("#doctor-grid").innerHTML = cards();
    bindCards();
    bindCarousel();
  }
  toast(
    saved.includes(id) ? "تمت الإضافة إلى المحفوظات" : "تمت الإزالة من المحفوظات",
  );
}
async function share(text, id) {
  const url = new URL(isNative()?publicDoctorUrl():location.href);
  if (isNative()){try{await shareNativeLink(text,id);}catch{}return;}
  if (id) url.searchParams.set("doctor", id);
  try {
    if (navigator.share) {
      await navigator.share({ title: "مِعيار", text, url: url.href });
    } else {
      await navigator.clipboard.writeText(url.href);
      toast("تم نسخ رابط المشاركة");
    }
  } catch (e) {
    if (e.name !== "AbortError") {
      toast("تعذّرت المشاركة. يمكنك نسخ رابط الصفحة.");
    }
  }
}
function bind() {
  arrangeTimetableNavigation();
  document.querySelector("#dismiss-auth-notice")?.addEventListener(
    "click",
    () => {
      authNotice = "";
      render();
    },
  );
  document.querySelector("#google-account")?.addEventListener(
    "click",
    () => googleSession ? openSettings() : openGoogleMessage(),
  );

  document.querySelector('#retry-study-plans')?.addEventListener('click',()=>{void refreshCloudStudyPlans().catch(()=>{});render();});
  document.querySelector("#retry-cloud")?.addEventListener(
    "click",
    () => loadCloud(),
  );
  document.querySelector("#open-settings")?.addEventListener(
    "click",
    openSettings,
  );
  document.querySelector("#page-close")?.addEventListener("click", previousPage);
  document.querySelector(".brand").onclick = (e) => {
    e.preventDefault();
    if (page === "home") return;
    setPage("home");
    render();
  };
  document.querySelectorAll("[data-page]").forEach((b) =>
    b.onclick = () => {
      if (b.dataset.page === page) return;
      setPage(b.dataset.page);
      query = "";
      savedOnly = false;
      render();
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  );
  document.querySelectorAll(".theme-toggle,.mobile-theme").forEach((b) =>
    b.onclick = () => toggleAppearance(b)
  );
  document.querySelector("#new-review")?.addEventListener(
    "click",
    () => reviewForm(),
  );
  const searchInput=document.querySelector('#search');
  if(searchInput){
    let timer,composing=false;
    const applySearch=()=>{
      clearTimeout(timer);
      if(!searchInput.isConnected||composing)return;
      query=searchInput.value.trim();
      document.querySelector('#doctor-grid')?.removeAttribute('aria-busy');
      syncHomeSearch();
      if(page==='ratings')document.querySelectorAll('.college-tab[data-college]').forEach(button=>{
        const selected=!searchKey(query)&&button.dataset.college===activeCollege;
        button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));
      });
      document.querySelector("#doctor-grid").innerHTML = page === "ratings" ? directoryRows() : cards();
      bindCards();
      bindCarousel();
    };
    const scheduleSearch=()=>{
      clearTimeout(timer);
      const clear=document.querySelector('#clear-search');if(clear)clear.hidden=!searchInput.value;
      if(!searchInput.value.trim()&&!composing){applySearch();return;}
      const grid=document.querySelector('#doctor-grid');
      if(grid&&!grid.hasAttribute('aria-busy')){grid.setAttribute('aria-busy','true');grid.innerHTML='<p class="muted" role="status">أكمل كتابة الاسم…</p>';}
      if(!composing)timer=setTimeout(applySearch,550);
    };
    searchInput.addEventListener('input',scheduleSearch);
    searchInput.addEventListener('compositionstart',()=>{composing=true;scheduleSearch();});
    searchInput.addEventListener('compositionend',()=>{composing=false;scheduleSearch();});
    searchInput.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&!composing){event.preventDefault();applySearch();}});
    searchInput.addEventListener('search',()=>{if(!searchInput.value)applySearch();});
  }
  document.querySelector("#clear-search")?.addEventListener("click", () => {
    const input = document.querySelector("#search");
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus({ preventScroll: true });
  });
  document.querySelectorAll("[data-college]").forEach((b) =>
    b.onclick = () => selectCollege(b.dataset.college)
  );
  bindCarousel();
  bindCards();
  document.querySelector("#filter")?.addEventListener("click", () => {
    setPage("ratings");
    render();
  });
  document.querySelector("#college-filter")?.addEventListener("change", (e) => {
    selectCollege(e.target.value);
  });
  document.querySelector("#saved-filter")?.addEventListener("click", () => {
    savedOnly = !savedOnly;
    render();
  });
  document.querySelector("#privacy")?.addEventListener(
    "click",
    () =>
      modal(
        "معايير مجتمع مِعيار",
        `<div class="policy"><p>1. تحدّث عن تجربتك الفعلية، وناقش الشرح والتعامل والدرجات بموضوعية.</p><p>2. لا تشارك بياناتك الشخصية أو بيانات الآخرين. لا تُعرض هويتك مع التعليق. درجتك الجديدة تُنشر دون اسم بعد اعتماد التقييم.</p><p>3. تُرفض الكلمات المسيئة الظاهرة في الفلتر المحلي. تُراجع التعليقات على الخادم قبل النشر عند تفعيل الاتصال.</p><p>4. ${
          configured
            ? "يمكن للإدارة استخدام معرّف الحساب لتطبيق الحظر والتقييد؛ لا يظهر مع التقييمات العامة. الدرجات الجديدة تُنشر دون هوية، والدرجات القديمة التي جُمعت بوصفها خاصة تبقى مخفية."
            : "هذه نسخة تجريبية ببيانات نموذجية وتخزين محلي."
        }</p></div>`,
      ),
  );
  document.querySelector("#notice").onclick = openNotifications;
  document.querySelector("#share-platform")?.addEventListener(
    "click",
    () => share("مِعيار — تجارب حقيقية، لاختيارات أفضل"),
  );
  document.querySelectorAll("[data-university-request]").forEach(button=>button.onclick=institutionRequestForm);
  document.querySelectorAll("[data-add-doctor]").forEach(button=>button.onclick=()=>requestDoctorForm());
  document.querySelector("#header-change-university")?.addEventListener("click",changeUniversityPage);
  document.querySelector("#my-requests-page")?.addEventListener("click", openRequests);
  bindAmbassadorPage();
  document.querySelector("#requests-refresh")?.addEventListener("click", loadMyRequests);
  document.querySelector("#requests-login")?.addEventListener("click", openGoogleMessage);
  document.querySelector("#my-reviews-page")?.addEventListener("click", () => myReviews());
  syncHomeSearch();
  bindAdmin();
  bindUniversityActivation();
  bindBulkDoctors();
}
function bindCards() {
  document.querySelectorAll("[data-rate-doctor]").forEach(button=>button.onclick=()=>reviewForm(Number(button.dataset.rateDoctor)));
  document.querySelectorAll("[data-request-doctor]").forEach(button=>button.onclick=()=>requestDoctorForm({name:query}));
  document.querySelectorAll('[data-compare]').forEach(button=>button.onclick=()=>toggleComparison(Number(button.dataset.compare)));
  updateComparison();
  document.querySelectorAll("[data-doctor]").forEach((b) =>
    b.onclick = () => detail(+b.dataset.doctor)
  );
  document.querySelectorAll("[data-save]").forEach((b) =>
    b.onclick = () => toggleSave(+b.dataset.save)
  );
}
function bindAdmin() {
  if (configured) {
    bindCloudAdmin();
    return;
  }
  if (!demoAdmin) return;
  for (
    const [form, array] of [["add-college", colleges], ["add-major", majors]]
  ) {
    document.getElementById(form)?.addEventListener("submit", (e) => {
      e.preventDefault();
      let n = new FormData(e.target).get("name").trim();
      if (n && !array.includes(n)) {
        array.push(n);
        if (form === "add-major") {
          majorColleges[n] = new FormData(e.target).get("college");
        }
        persist();
        render();
        toast("تمت الإضافة");
      }
    });
  }
  for (const [attr, array] of [["college", colleges], ["major", majors]]) {
    document.querySelectorAll(`[data-delete-${attr}]`).forEach((b) =>
      b.onclick = () => {
        array.splice(
          +b.dataset[attr === "college" ? "deleteCollege" : "deleteMajor"],
          1,
        );
        persist();
        render();
      }
    );
  }
  document.querySelectorAll("[data-verify]").forEach((b) =>
    b.onclick = () => {
      let d = doctors.find((x) => x.id === +b.dataset.verify);
      d.verified = !d.verified;
      persist();
      render();
    }
  );
  document.querySelectorAll("[data-delete-doctor]").forEach((b) =>
    b.onclick = () => {
      doctors = doctors.filter((d) => d.id !== +b.dataset.deleteDoctor);
      persist();
      render();
    }
  );
  document.querySelectorAll("[data-reject]").forEach((b) =>
    b.onclick = () => {
      requests.splice(+b.dataset.reject, 1);
      persist();
      render();
    }
  );
  document.querySelectorAll("[data-approve]").forEach((b) =>
    b.onclick = () => {
      const r = requests.splice(+b.dataset.approve, 1)[0];
      const id = Date.now();
      doctors.push({
        id,
        name: r.name,
        college: r.college,
        major: r.major,
        subjects: r.withoutReview?[]:[r.subject],
        score: r.withoutReview?0:r.score,
        count: r.withoutReview?0:1,
        color: "olive",
        initials: r.name.split(" ").filter(Boolean).slice(0, 2).map((x) => x[0])
          .join(" "),
        verified: false,
        quote: r.comment,
      });
      if(!r.withoutReview)reviews.push({ ...r, doctor: id });
      persist();
      render();
    }
  );
  document.querySelector("#add-doctor")?.addEventListener("click", () => {
    modal(
      "إضافة دكتور",
      `<form id="doctor-form"><label>الاسم الثلاثي<input name="name" required></label><label>التخصص<select name="major">${
        majors.map((m) => `<option>${escapeHtml(m)}</option>`).join("")
      }</select></label><label>المادة<input name="subject" required></label><button class="primary">إضافة الدكتور</button></form>`,
    );
    document.querySelector("#doctor-form").onsubmit = (e) => {
      e.preventDefault();
      let f = new FormData(e.target);
      doctors.push({
        id: Date.now(),
        name: f.get("name"),
        college: majorColleges[f.get("major")],
        major: f.get("major"),
        subjects: [f.get("subject")],
        score: 0,
        count: 0,
        color: "blue",
        initials: f.get("name").slice(0, 2),
        verified: false,
        quote: "لم تُضف تجارب بعد.",
      });
      persist();
      closeModal();
      setTimeout(render, 200);
    };
  });
  document.querySelector("#user-action")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    storage.setItem("athar-user-" + f.get("user"), f.get("action"));
    toast("تم حفظ الإجراء محليًا للتجربة");
  });
}

function openAccountDeletion(){
  if(!googleSession){storage.setItem('miyar-delete-account-intent','true');openGoogleMessage();return;}
  storage.removeItem('miyar-delete-account-intent');
  modal('حذف حساب مِعيار',`<form id="delete-account-form"><p>سيُحذف حسابك وملفك وتقييماتك ودرجاتك وطلباتك وإعجاباتك، ومساهمات جلسات الزائر المرتبطة بحسابك. لا يمكن التراجع بعد الحذف.</p><p class="muted">لا يؤدي حذف حسابك إلى حذف حساب Google أو Apple، أو خطط المنصة أو بيانات الدكاترة وتقييمات الطلاب الآخرين.</p><label>للتأكيد، اكتب «حذف حسابي»<input name="confirmation" required autocomplete="off" placeholder="حذف حسابي"></label><p class="form-error" role="alert"></p><button type="submit" class="danger">حذف حسابي نهائيًا</button><button type="button" class="secondary" id="cancel-delete-account">إلغاء</button></form>`);
  const form=document.querySelector('#delete-account-form');form.querySelector('#cancel-delete-account').onclick=closeModal;
  form.onsubmit=async event=>{event.preventDefault();const text=form.elements.confirmation.value;if(text!=='حذف حسابي'){form.querySelector('.form-error').textContent='اكتب «حذف حسابي» لتأكيد الإزالة النهائية.';return;}const button=form.querySelector('[type=submit]');button.disabled=true;
   try{const owner=googleSession.user.id;await api('account.delete',{confirmation:text});localSignOut=true;await signOutGoogle();clearGuestSession();
    try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key?.includes(owner))storage.removeItem(key);}}catch{}
    saved=[];savedOnly=false;query='';storage.removeItem('athar-saved');
    for(const key of ['miyar-profile','miyar-guest-token'])storage.removeItem(key);
    guestProfile=null;googleSession=null;cloudMe=null;cloudQueue=null;studentProfile=null;signedOut=true;storage.setItem('miyar-session','signed-out');setPage('home');document.body.classList.remove('modal-open');localSignOut=false;render();toast('حُذف حسابك وبياناته.');
   }catch(error){localSignOut=false;if(form.isConnected){form.querySelector('.form-error').textContent=error.message;button.disabled=false;}}
  };
}
function accountDeletionIntent(){if(!storage.getItem('miyar-delete-account-intent'))return;openAccountDeletion();}
function openSettings() {
  const profile = studentProfile ||
    {
      name: signedOut ? "" : displayName() === "طالبنا" ? "" : displayName(),
      major: majors[0] || "",
      level: 1,
    };
  modal(
    "إعداداتك في مِعيار",
    `<form id="settings-form">
     <nav class="settings-section-nav" aria-label="أقسام الإعدادات">
      <button type="button" data-settings-section="profile">${ic('profile')} بياناتي</button>
      <button type="button" data-settings-section="display">${ic('sun')} التخصيص</button>
      <button type="button" data-settings-section="activity">${ic('bell')} نشاطي</button>
      <button type="button" data-settings-section="account">${ic('shield')} الحساب</button>
     </nav>
     <section id="settings-profile" class="settings-section" aria-labelledby="settings-profile-title">
      <h3 id="settings-profile-title" tabindex="-1">الملف الدراسي</h3>
      ${configured && (cloudMe || guestProfile) && cloudCatalogue?.universities?.length
       ? `<div class="settings-university"><div><small>الجامعة</small><strong>${escapeHtml(selectedUniversity()?.name || 'لم تحدد جامعتك')}</strong></div>${onlyNajran()?'':`<button type="button" class="secondary" id="change-university">${ic('cap')} تغيير الجامعة</button>`}</div>`
       : ''}
      <label>اسم الطالب<input name="name" required maxlength="60" autocomplete="name" placeholder="كيف تحب أن نناديك؟" value="${
      escapeHtml(profile.name)
    }"></label><div class="form-grid"><label>التخصص<select name="major" ${!configured || studentMajors().length ? "required" : ""}>${
      configured
        ? (studentMajors().length ? studentMajors().map((m) =>
          `<option value="${m.id}" ${
            selectedStudentMajor()?.id === m.id ? "selected" : ""
          }>${escapeHtml(m.name)} · ${
            escapeHtml(
              cloudCatalogue.colleges.find((c) => c.id === m.college_id)
                ?.name || "",
            )
          }</option>`
        ).join("") : '<option value="">لم تُضف تخصصات لهذه الجامعة بعد</option>')
        : [...new Set([profile.major, ...majors])].filter(Boolean).map((m) =>
          `<option ${profile.major === m ? "selected" : ""}>${
            escapeHtml(m)
          }</option>`
        ).join("")
    }</select></label><label>المستوى الدراسي<select name="level" required>${
      Array.from({ length: 12 }, (_, i) => i + 1).map((l) =>
        `<option value="${l}" ${
          +profile.level === l ? "selected" : ""
        }>المستوى ${l.toLocaleString("en-US")}</option>`
      ).join("")
    }</select></label></div>
      <div class="form-error" role="alert"></div>
      <button class="primary settings-save">${ic('check')} حفظ البيانات</button>
      <p class="local-note">لا يظهر اسمك مع التقييمات.</p>
     </section>
     <section id="settings-display" class="settings-section" aria-labelledby="settings-display-title">
      <h3 id="settings-display-title" tabindex="-1">تخصيص العرض</h3>
      <p class="settings-section-note">تُحفظ تفضيلات العرض على هذا الجهاز تلقائيًا.</p>
      ${appearanceSettings()}<section class="font-settings"><div><h3>حجم الخط</h3><p>اختر الحجم الأريح لك. يُحفظ اختيارك تلقائيًا.</p></div><div class="font-stepper"><button type="button" id="font-smaller" aria-label="تصغير الخط">−</button><output id="font-size-value" aria-live="polite">${
      Math.round(fontScale * 100).toLocaleString("en-US")
    }٪</output><button type="button" id="font-larger" aria-label="تكبير الخط">+</button></div><div class="font-preview">مِعيار… لاختيارٍ أوضح وتجربةٍ أفضل.</div><button type="button" id="font-reset" class="text-button">استعادة الحجم الافتراضي</button></section>
      ${displaySettings()}
     </section>
     <section id="settings-activity" class="settings-section" aria-labelledby="settings-activity-title">
      <h3 id="settings-activity-title" tabindex="-1">نشاطك على مِعيار</h3>
      <div class="settings-shortcuts">
       <button type="button" class="secondary my-reviews-settings" id="my-reviews-settings">${ic('star')} تقييماتي وطلبات التعديل</button>
       <button type="button" class="secondary my-reviews-settings" id="my-requests-settings">${ic('bell')} متابعة طلباتي وقرارات الإدارة</button>
       <button type="button" class="secondary my-reviews-settings" id="install-app">${ic('plus')} تثبيت مِعيار على الجهاز</button>
      </div>
     </section>
     <section id="settings-account" class="settings-section" aria-labelledby="settings-account-title">
      <h3 id="settings-account-title" tabindex="-1">الحساب والجهاز</h3>
      ${
      configured
        ? `<div class="cloud-identity">${
          cloudMe
            ? `<span>معرّف حسابك: <bdi class="short-account-id" dir="ltr">${escapeHtml(cloudMe.id.slice(0, 8).toUpperCase())}</bdi></span><button type="button" class="text-button" id="copy-account-id">نسخ المعرّف الكامل</button><div id="account-id-copy-fallback" hidden></div>`
            : "تسجيل الدخول اختياري لحفظ ملفك ومتابعة طلباتك."
        }</div>`
        : ""
    }${
      signedOut
        ? ""
        : `<div class="logout-section"><button type="button" id="logout" class="logout-button">${
          ic("logout")
        } تسجيل الخروج</button><small>${
          configured
            ? "إنهاء جلسة مِعيار على هذا الجهاز."
            : "الخروج من ملفك المحلي في مِعيار."
        }</small></div>`
    }${googleSession?'<button type="button" class="text-button danger" id="delete-my-account">حذف حسابي</button>':''}</section></form>`,
  );
  const settings=document.querySelector('#settings-form');
  settings.querySelectorAll('[data-settings-section]').forEach(button=>{
    button.onclick=()=>{
      const heading=settings.querySelector('#settings-'+button.dataset.settingsSection+'-title');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    };
  });
  settings.querySelectorAll('[data-display-setting]').forEach(control=>{
    control.onchange=()=>{
      setDisplayPreference(control.dataset.displaySetting,control.value);
    };
  });
  document.querySelector("#delete-my-account")?.addEventListener("click",openAccountDeletion);
  document.querySelector("#my-requests-settings")?.addEventListener("click", openRequests);
  const accountId = cloudMe?.id;
  document.querySelector('#copy-account-id')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(accountId);
      toast('نُسخ معرّف الحساب الكامل.');
    } catch {
      const fallback = document.querySelector('#account-id-copy-fallback');
      if (!fallback) return;
      fallback.hidden = false;
      fallback.innerHTML = `<label>انسخ المعرّف المحدد<input readonly dir="ltr" aria-label="معرّف الحساب الكامل" value="${escapeHtml(accountId)}"></label>`;
      fallback.querySelector('input').focus();
      fallback.querySelector('input').select();
    }
  });
  document.querySelector("#install-app")?.addEventListener("click", () => installPlatform(modal,toast));
  document.querySelector("#my-reviews-settings")?.addEventListener("click", () => myReviews());
  document.querySelector("#change-university")?.addEventListener("click", changeUniversityPage);
  document.querySelectorAll("[data-color-option]").forEach((button) => {
    button.onclick = () => {
      applyPlatformColor(button.dataset.colorOption);
      document.querySelectorAll("[data-color-option]").forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
    };
  });
  document.querySelectorAll("[data-appearance]").forEach((button) => {
    button.onclick = () => {
      setAppearance(button.dataset.appearance, button);
    };
  });
  const updateFont = (delta) => {
    fontScale =
      Math.round(Math.max(.9, Math.min(1.3, fontScale + delta)) * 100) / 100;
    storage.setItem("miyar-font-scale", fontScale);
    document.documentElement.style.setProperty("--font-scale", fontScale);
    document.querySelector("#font-size-value").textContent =
      Math.round(fontScale * 100).toLocaleString("en-US") + "٪";
    document.querySelector("#font-smaller").disabled = fontScale <= .9;
    document.querySelector("#font-larger").disabled = fontScale >= 1.3;
  };
  document.querySelector("#font-smaller").onclick = () => updateFont(-.1);
  document.querySelector("#font-larger").onclick = () => updateFont(.1);
  document.querySelector("#font-reset").onclick = () => {
    fontScale = 1;
    updateFont(0);
  };
  updateFont(0);
  document.querySelector("#settings-form").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = f.get("name").trim();
    if (!name) {
      e.target.elements.name.setCustomValidity("اكتب اسمك أولًا");
      e.target.elements.name.reportValidity();
      e.target.elements.name.oninput = () =>
        e.target.elements.name.setCustomValidity("");
      return;
    }
    if (configured) {
      const button = e.target.querySelector(".settings-save");
      button.disabled = true;
      try {
        const majorId = f.get("major") ? Number(f.get("major")) : null;
        if(!googleSession){
          if(!majorId)throw new Error('اختر تخصصك أولًا.');
          guestProfile={...guestProfile,...await api('guest.major',{majorId})};
        }else{
        if (!(await getGoogleSession())) throw new Error("سجّل الدخول باستخدام Google أولًا.");
        if (!cloudMe) await connectCloudAccount(false);
        if (!cloudMe) throw new Error("تعذّر التحقق من حسابك.");
        await api("profile", { name, majorId, level: Number(f.get("level")) });
        cloudMe = {
          ...cloudMe,
          name,
          major_id: majorId,
          level: Number(f.get("level")),
        };
        }
        studentProfile = {
          name,
          major: cloudCatalogue?.majors.find((m) => m.id === majorId)?.name ||
            "",
          level: Number(f.get("level")),
        };
      } catch (error) {
        const errorBox = document.querySelector(".form-error");
        if (errorBox) errorBox.textContent = error.message;
        return;
      } finally {
        button.disabled = false;
      }
    } else {studentProfile = {
        name,
        major: f.get("major"),
        level: +f.get("level"),
      };}
    storage.setItem("miyar-profile", JSON.stringify(studentProfile));
    storage.setItem("miyar-session", "active");
    signedOut = false;
    document.body.classList.remove("modal-open");
    render();
    toast("تم حفظ إعداداتك، يا " + studentProfile.name);
  };
  document.querySelector("#logout")?.addEventListener("click", () => {
    modal(
      "تسجيل الخروج",
      `<div class="logout-confirm"><span class="settings-avatar">${
        ic("logout")
      }</span><h3>هل تريد تسجيل الخروج؟</h3><p>سنزيل اسمك وتخصصك ومستواك من هذا الجهاز. ستبقى تفضيلات المظهر وحجم الخط.</p><button class="primary" id="confirm-logout">تسجيل الخروج</button><button class="secondary" id="cancel-logout">البقاء في مِعيار</button></div>`,
    );
    document.querySelector("#cancel-logout").onclick = openSettings;
    document.querySelector("#confirm-logout").onclick = async () => {
      const button = document.querySelector("#confirm-logout");
      button.disabled = true;
      if (configured) {
        try {
          localSignOut = true;
          await signOutGoogle();
          googleSession = null;
        } catch (error) {
          localSignOut = false;
          button.disabled = false;
          toast(error.message);
          return;
        }
      }

      studentProfile = null;
      cloudMe = null;
      cloudQueue = null;
      signedOut = true;
      setPage("home");
      query = "";
      activeMajor = "الكل";
      savedOnly = false;
      storage.removeItem("miyar-profile");
      storage.setItem("miyar-session", "signed-out");
      document.body.classList.remove("modal-open");
      localSignOut = false;
      render();
    };
  });
}
function renderSignedOut() {
  document.querySelector("#app").innerHTML =
    `<main class="signed-out-page"><section class="signed-out-card"><div class="brand">${logo}</div><span class="settings-avatar">${
      ic("check")
    }</span><h1>تم تسجيل خروجك</h1><p>نراك قريبًا في مِعيار.<br>${
      configured
        ? "يمكنك الدخول باستخدام Google أو التصفح كزائر."
        : "يمكنك إنشاء ملفك المحلي من جديد أو التصفح كزائر."
    }</p><button class="primary" id="sign-in">الدخول مجددًا</button><button class="secondary" id="browse-guest">التصفح كزائر</button></section></main><div id="modal-root"></div><div id="toast" role="status"></div>`;
  document.querySelector("#sign-in").onclick = () =>
    configured ? startGoogleLogin() : openSettings();
  document.querySelector("#browse-guest").onclick = () => {
    signedOut = false;
    setPage("home");
    storage.setItem("miyar-session", "guest");
    if (configured && onlyNajran()) void loadCloud();
    else render();
  };
}
function majorBelongs(name, college) {
  return configured
    ? Boolean(
      studentMajors().some((m) =>
        m.name === name &&
        cloudCatalogue.colleges.find((c) => c.id === m.college_id)?.name ===
          college
      ),
    )
    : majorColleges[name] === college;
}
function connectionBanner() {
  const notice = authNotice
    ? `<div class="connection-banner error" role="alert">${
      escapeHtml(authNotice)
    }<button id="dismiss-auth-notice" aria-label="إغلاق تنبيه الدخول">إغلاق</button></div>`
    : "";
  if (!configured) {
    return notice +
      '<div class="connection-banner demo">نسخة عرض تجريبية · التقييمات الحالية نموذجية والحفظ محلي.</div>';
  }
  if (cloudStatus === "loading") {
    return notice +
      '<div class="connection-banner" role="status">جارٍ تحميل تقييمات مِعيار…</div>';
  }
  if (cloudStatus === "error") {
    return notice +
      `<div class="connection-banner error" role="alert">${
        escapeHtml(cloudError)
      }<button id="retry-cloud">إعادة المحاولة</button></div>`;
  }
  return notice +
    `<div class="connection-banner live"><span></span>${escapeHtml(selectedUniversity()?.name || "مِعيار")} · <span data-online-count title="جلسات المنصة النشطة في جميع الجامعات خلال آخر 90 ثانية">${onlineCountText()}</span></div>`;
}
function refreshCloudStudyPlans() {
  if (cloudPlansPending) return cloudPlansPending;
  cloudPlansError='';
  const pending=api('study.plans').then(plans=>{
    setUploadedStudyPlans(plans);cloudPlansReady=true;
  }).catch(error=>{cloudPlansError=error.message;throw error;}).finally(()=>{
    if(cloudPlansPending===pending)cloudPlansPending=null;
    if(!cloudBooting&&page==='advisor'&&!document.querySelector('.modal-backdrop'))render();
    else if(!cloudBooting&&page==='home')refreshHomeCourseCard();
  });
  cloudPlansPending=pending;
  return pending;
}
function scheduleStudyPlans() {
  if(cloudPlansReady||cloudPlansPending||!selectedUniversity()?.enabled)return;
  const load=()=>{if(!cloudPlansReady&&!cloudPlansPending)void refreshCloudStudyPlans().catch(()=>{});};
  if(window.requestIdleCallback)window.requestIdleCallback(load,{timeout:1000});else setTimeout(load,120);
}
async function refreshCloudCatalogue({includePlans=true}={}) {
  const plans=includePlans?refreshCloudStudyPlans().catch(()=>null):null;
  const data=await api('catalogue');
  if(plans)await plans;
  if (!Array.isArray(data.colleges)||!Array.isArray(data.majors)||!Array.isArray(data.doctors))throw new Error('تعذّر قراءة دليل المنصة.');
  cloudCatalogue=data;
  scopeCatalogue();
  cloudStatus='ready';cloudError='';
}

async function loadCloud() {
  if (cloudLoadPending) return cloudLoadPending;
  cloudLoadPending = (async () => {
    cloudStatus = 'loading';
    cloudError = '';
    const guestSession = ensureGuestSession().then(guest => { guestProfile = guest; return guest; }).catch(() => null);
    let catalogueError = null;
    const catalogue = refreshCloudCatalogue({includePlans:['advisor','admin'].includes(page)}).catch(error => { catalogueError = error; });
    let loadedGeneration = -1;
    const restoreAccount = async () => {
      while (googleSession) {
        const owner = googleSession.user.id, generation = authGeneration;
        await connectCloudAccount(false);
        if (owner === googleSession?.user.id && generation === authGeneration) break;
      }
      loadedGeneration = authGeneration;
    };
    const account = (async () => {
      const generation = authGeneration;
      try {
        const session = await initializeAuth();
        // A newer sign-in/sign-out event wins over an older startup result.
        if (generation === authGeneration || googleSession?.user.id === session?.user.id) googleSession = session;
      } catch (error) { authNotice = error.message; }
      await restoreAccount();
    })();
    await Promise.all([catalogue, account]);
    // Member entry never waits for the independent guest/presence request.
    do {
      if (loadedGeneration !== authGeneration) await restoreAccount();
      if (!googleSession) await guestSession;
      if (!catalogueError) {
        try { await selectNajranAutomatically(); }
        catch (error) { catalogueError = error; }
      }
    } while (loadedGeneration !== authGeneration);
    scopeCatalogue();
    if (cloudMe && studentProfile) studentProfile.major = cloudCatalogue?.majors.find(major => major.id === cloudMe.major_id)?.name || '';
    cloudStatus = catalogueError ? 'error' : 'ready';
    cloudError = catalogueError?.message || '';
    cloudBooting = false;
    if (!document.querySelector('.modal-backdrop')) render();
    const id = Number(new URLSearchParams(location.search).get('doctor'));
    if (!needsUniversity() && !needsStudentMajor() && doctors.some(doctor => doctor.id === id)) detail(id);
    void guestSession.then(() => refreshPresence());
    scheduleStudyPlans();
    refreshSavedUpdates();
    accountDeletionIntent();
  })().finally(() => { cloudLoadPending = null; });
  return cloudLoadPending;
}
async function connectCloudAccount(update = true) {
  let session;
  const generation = authGeneration;
  try { session = await getGoogleSession(); }
  catch (error) {
    if (generation === authGeneration) {
      cloudMe = null;
      if (update) toast(error.message);
    }
    return null;
  }
  if (!session || session.user.id !== googleSession?.user.id || generation !== authGeneration) return null;
  const owner = session.user.id;
  if (!cloudAuthPending || cloudAuthPending.owner !== owner || cloudAuthPending.generation !== generation) {
    const request = { owner, generation, promise: null };
    request.promise = api('me').then(me => {
      if (googleSession?.user.id !== owner || authGeneration !== generation) return null;
      cloudMe = me;
      scopeCatalogue();
      queueMicrotask(refreshSavedUpdates);
      studentProfile = { name: me.name, major: cloudCatalogue?.majors.find(major => major.id === me.major_id)?.name || '', level: me.level || 1 };
      signedOut = false;
      storage.setItem('miyar-session', 'active');
      return me;
    }).catch(error => {
      if (googleSession?.user.id === owner && authGeneration === generation) {
        cloudMe = null;
        if (update) toast(error.message);
      }
      return null;
    }).finally(() => { if (cloudAuthPending === request) cloudAuthPending = null; });
    cloudAuthPending = request;
  }
  const me = await cloudAuthPending.promise;
  if (me && generation === authGeneration && update && !cloudBooting && !document.querySelector('.modal-backdrop') && !signedOut) render();
  return me;
}
async function startGoogleLogin() {
  const button = document.querySelector("#google-signin") ||
    document.querySelector("#sign-in");
  if (button) button.disabled = true;
  try {
    await signInGoogle();
    if(isNative()&&button)button.disabled=false;
  } catch (error) {
    const box = document.querySelector(".google-login-error");
    if (box) box.textContent = error.message;
    else toast(error.message);
    if (button) button.disabled = false;
  }
}
function openGoogleMessage() {
  modal(
    "الدخول إلى مِعيار",
    `<div class="login-explainer"><span class="settings-avatar">${
      ic("shield")
    }</span><h3>تجربتك تبدأ بخطوة بسيطة</h3><p>يمكنك التقييم كزائر. سجّل الدخول بحساب Google لحفظ ملفك ومتابعة طلباتك. لا يظهر اسمك أو بريدك مع التقييمات.</p><button class="google-signin-button" id="google-signin"><span class="google-g" aria-hidden="true">G</span>الدخول باستخدام Google</button>${nativePlatform()==='ios'||storage.getItem('miyar-delete-account-intent')?'<button type="button" class="secondary apple-signin-button" id="apple-signin">الدخول باستخدام Apple</button>':''}<p class="google-login-error form-error" role="alert"></p><p class="local-note"><a href="${import.meta.env.BASE_URL}privacy.html" target="_blank" rel="noopener noreferrer">سياسة الخصوصية</a> · <a href="${import.meta.env.BASE_URL}terms.html" target="_blank" rel="noopener noreferrer">شروط الاستخدام</a></p><small class="muted">يمكنك تصفّح الدكاترة دون تسجيل الدخول.</small></div>`,
  );
  document.querySelector("#google-signin").onclick = startGoogleLogin;
  document.querySelector("#apple-signin")?.addEventListener("click",async event=>{const button=event.currentTarget;button.disabled=true;try{await signInApple();}catch(error){const box=document.querySelector(".google-login-error");if(box)box.textContent=error.message;}finally{if(button.isConnected)button.disabled=false;}});
}
function requireCloudAccount(next) {
  if(cloudStatus==='loading'){
    toast('انتظر اكتمال تحميل المنصة، أو أعد المحاولة.');
    return false;
  }
  if (needsUniversity()) {
    if(googleSession)toast('حدّد جامعتك من زر «تغيير الجامعة» أعلى المنصة لإكمال هذه الخطوة.');
    else openUniversityChoice(true);
    return false;
  }
  if (!googleSession) {
    openGoogleMessage();
    return false;
  }
  if (cloudStatus !== "ready") {
    toast("انتظر اكتمال تحميل المنصة، أو أعد المحاولة.");
    return false;
  }
  if (!cloudMe) {
    connectCloudAccount(false).then((me) => {
      if (!me) {
        toast("تعذّر التحقق من الحساب. حاول مجددًا.");
        return;
      }
      render();
      next?.();
    });
    return false;
  }
  if (cloudMe.status !== "active") {
    toast("حسابك مقيّد عن إضافة التقييمات.");
    return false;
  }
  return true;
}
async function cloudDoctorDetail(id, subject = "") {
  const doctor = doctors.find((item) => item.id === id);
  if (!doctor) return;
  modal("تقييمات الدكتور", '<p class="muted" data-detail-loading>جارٍ تحميل التجارب…</p>');
  const loading = document.querySelector("[data-detail-loading]");
  try {
    const [rows, summary] = await Promise.all([api("reviews", {doctor:id, ...(subject ? {subject} : {})}), api("doctor.summary", {doctor:id, ...(subject ? {subject} : {})}).catch(() => null)]);
    if (!loading.isConnected) return;
    const reviewSection=rows.length?reviewCarousel(rows.map((row) => `<article class="review-comment"><b>${escapeHtml(row.subject)}</b>${reviewTagLabels(row.tags)}${row.comment?`<p>${escapeHtml(row.comment)}</p>`:'<p class="muted">تقييم بالمؤشرات دون تعليق.</p>'}${reviewMetrics(row.scores)}${publicReviewGrade(row)}<small>طالب مجهول · تاريخ التقييم: ${reviewDate(row.date)}</small><div class="review-tools">${reviewLikeButton(row)}<button class="text-button" data-report-review="${row.id}">الإبلاغ عن التقييم</button></div></article>`),'published-reviews'):'<div id="published-reviews"><p class="empty">لا توجد تقييمات منشورة لهذه المادة بعد.</p></div>';
    modal("تقييمات الدكتور", `<div class="detail-person"><span class="avatar ${doctor.color}" aria-hidden="true">${ic("profile")}</span><div><h2>${escapeHtml(doctor.name)} ${doctor.verified?verifiedBadge:""} ${officeBadge(doctor)}</h2><p>${escapeHtml(doctor.major)}</p></div><strong>${doctor.count ? doctor.score : "—"}<small>/100</small></strong></div><p class="muted">المتوسط العام لجميع المواد · ${doctor.count} تقييمًا</p><section class="doctor-overall-metrics" aria-label="متوسط معايير الدكتور لجميع التقييمات المنشورة">${reviewMetrics(doctor.scores,{empty:!doctor.count})}</section><button type="button" class="secondary detail-compare-button" id="detail-compare" data-compare="${id}">${ic('compare')} قارن الدكتور</button><label class="subject-filter">فلترة التقييمات حسب المادة<select id="review-subject-filter"><option value="">جميع المواد</option>${[...new Set([...(doctor.subjects||[]), ...rows.map((row) => row.subject)])].map((name) => `<option value="${escapeHtml(name)}" ${subject===name ? "selected" : ""}>${escapeHtml(name)}</option>`).join("")}</select></label>${reviewSection}${summaryPanel(summary)}<div class="detail-actions"><button class="primary" id="detail-rate">${ic("plus")} أضف تقييم</button><button class="secondary" id="share-doctor">${ic("share")} مشاركة الرابط</button><button class="secondary" id="share-doctor-card">${ic("share")} مشاركة بطاقة الدكتور</button><button class="secondary" id="save-detail">${ic("bookmark")} ${saved.includes(id) ? "محفوظ" : "حفظ"}</button><button class="secondary" id="detail-mine">تعديل تقييمي</button></div>`);
    document.querySelector('#detail-compare').onclick=()=>toggleComparison(id);syncComparisonButtons();
    bindReviewCarousel(document.querySelector('#published-reviews')?.closest('.review-carousel'));
    reviewLikes.mount(document.querySelector('#published-reviews'));
    document.querySelector("#review-subject-filter").onchange = (event) => cloudDoctorDetail(id,event.target.value);
    document.querySelectorAll("[data-report-review]").forEach((button) => button.onclick = () => reportReview(Number(button.dataset.reportReview)));
    document.querySelector("#detail-rate").onclick = () => reviewForm(id);
    document.querySelector("#detail-mine").onclick = () => myReviews(id);
    const correction = document.createElement('button');
    correction.type = 'button'; correction.className = 'secondary';
    correction.id = 'suggest-doctor-correction'; correction.textContent = 'اقتراح تصحيح بيانات الدكتور';
    correction.onclick = () => doctorCorrectionForm(id);
    document.querySelector('.detail-actions').append(correction);
    document.querySelector("#share-doctor-card").onclick = () => shareDoctorCard(doctor);
    document.querySelector("#share-doctor").onclick = () => share(`تعرّف على تقييمات ${doctor.name} في مِعيار`,id);
    document.querySelector("#save-detail").onclick = (event) => { toggleSave(id); event.currentTarget.innerHTML=ic("bookmark")+(saved.includes(id)?" محفوظ":" حفظ"); };
  } catch(error) { if (loading.isConnected) modal("تعذّر تحميل التقييمات",`<p role="alert">${escapeHtml(error.message)}</p>`); }
}
async function loadCloudQueue(update = true) {
  if (!cloudMe?.isAdmin || cloudQueueLoading) return;
  const owner = cloudMe.id;
  cloudQueueLoading = true;
  try {
    const queue = await api("admin", { operation: "queue" });
    if (cloudMe?.id === owner && cloudMe.isAdmin) cloudQueue = queue;
  } catch (error) {
    if (cloudMe?.id === owner && cloudMe.isAdmin) cloudQueue = { error: error.message, doctors: [], reviews: [] };
  } finally {
    cloudQueueLoading = false;
  }
  if (update && page === "admin" && cloudMe?.id === owner) render();
}
function cloudAdmin() {
  if (!cloudMe?.isAdmin) {
    return '<div class="empty">هذه الصفحة متاحة للأدمن بعد التحقق من حسابه.</div>';
  }
  if (!studyEditor) {
    if (!adminToolsError) ensureAdminTools();
    return `<div class="page-title"><h1>لوحة التحكم</h1></div><section class="panel" role="status">${adminToolsError?'<p>تعذّر تحميل أدوات الإدارة.</p><button type="button" class="secondary" id="retry-admin-tools">إعادة المحاولة</button>':'جارٍ تجهيز أدوات الإدارة…'}</section>`;
  }
  const records = cloudCatalogue || { colleges: [], majors: [] };
  const majorOptions = records.majors.map((m) =>
    `<option value="${m.id}">${escapeHtml(m.name)} · ${
      escapeHtml(
        (records.colleges.find((c) => c.id === m.college_id)?.name || "") + " · " + (records.universities?.find((u) => u.id === records.colleges.find((c) => c.id === m.college_id)?.university_id)?.name || ""),
      )
    }</option>`
  ).join("");
  const queue = cloudQueue;
  const allDoctors = records.doctors || [];
  initAdminFilters();
  return `<div class="page-title admin-page-title"><div class="eyebrow">إدارة مِعيار</div><h1>لوحة التحكم</h1><p>طلباتك وأدوات الإدارة مرتبة في أقسام واضحة. اختر القسم أو ابحث عن الإجراء الذي تحتاجه.</p><button class="secondary" id="refresh-cloud-admin">تحديث قائمة الطلبات</button></div><div class="admin-grid" id="admin-panel-source">${publishedReviews.panel()}${studyEditor.panel()}${studyImport.panel()}${fileManager.panel()}<section class="panel academic-management" id="admin-universities"><h2>إدارة الجامعات</h2>${universityAvailabilityControls(records.universities || [])}<p class="muted">جهّز كليات الجامعة وتخصصاتها، ثم فعّل الجامعة لإتاحتها للطلاب. اعتماد طلب الإضافة لا يفعّلها تلقائيًا.</p><p class="admin-context-hint">نحتفظ بآخر جامعة وكلية اخترتها لتكمل الإضافة دون إعادة الاختيار.</p><form id="cloud-add-university"><label>إضافة جامعة<input name="name" required minlength="2" maxlength="100" placeholder="اسم الجامعة"></label><button class="primary">إضافة جامعة</button></form><div class="admin-record-list" role="region" tabindex="0" aria-label="الجامعات المضافة">${(records.universities || []).map((university) => `<div class="admin-row"><span>${escapeHtml(university.name)}<small>${records.colleges.filter((college) => college.university_id === university.id).length.toLocaleString('en-US')} كلية مضافة</small></span><div class="university-admin-actions"><button type="button" class="secondary" data-university-enable="${university.id}" data-enabled="${university.enabled===true}">${university.enabled===true?'إيقاف الإتاحة':'تفعيل الجامعة'}</button><button type="button" class="danger" data-cloud-operation="university.delete" data-id="${university.id}" aria-label="حذف ${escapeHtml(university.name)}">حذف الجامعة</button></div></div>`).join('') || '<p class="muted">لا توجد جامعات مضافة.</p>'}</div></section><section class="panel academic-management" id="admin-colleges"><h2>إدارة الكليات</h2><form id="cloud-add-college"><label>إضافة كلية<select name="universityId" required><option value="">اختر الجامعة</option>${(records.universities || []).map((u) => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join("")}</select><input name="name" required minlength="2" maxlength="100" placeholder="اسم الكلية"></label><button class="primary">إضافة الكلية</button></form><div class="admin-record-list" aria-label="الكليات المضافة">${
    records.colleges.map((c) =>
      `<div class="admin-row"><span>${
        escapeHtml(c.name)
      }<small>${escapeHtml(records.universities?.find((u) => u.id === c.university_id)?.name || "")}</small></span><button class="danger" data-cloud-operation="college.delete" data-id="${c.id}">حذف</button></div>`
    ).join("")
  }</div></section><section class="panel academic-management" id="admin-majors"><h2>إدارة التخصصات</h2><form id="cloud-add-major"><label>إضافة تخصص<select name="collegeId" required>${
    records.colleges.map((c) =>
      `<option value="${c.id}">${escapeHtml(c.name)} · ${escapeHtml(records.universities?.find((u) => u.id === c.university_id)?.name || "")}</option>`
    ).join("")
  }</select><input name="name" required minlength="2" maxlength="100" placeholder="اسم التخصص"></label><button class="primary">إضافة التخصص</button></form><div class="admin-record-list" aria-label="التخصصات المضافة">${
    records.majors.map((m) =>
      `<div class="admin-row"><span>${escapeHtml(m.name)}<small>${
        escapeHtml(
          (records.colleges.find((c) => c.id === m.college_id)?.name || "") + " · " + (records.universities?.find((u) => u.id === records.colleges.find((c) => c.id === m.college_id)?.university_id)?.name || ""),
        )
      }</small></span><button class="danger" data-cloud-operation="major.delete" data-id="${m.id}">حذف</button></div>`
    ).join("")
  }</div></section><section class="panel" id="admin-doctors"><h2>إدارة الدكاترة</h2>${bulkDoctorForm()}${doctorScopeRemoval.panel()}<form id="cloud-add-doctor"><label>الاسم الثلاثي والمسمى<input name="name" required minlength="8" maxlength="100" placeholder="مثال: د. أحمد محمد العتيبي أو م. خالد عبدالله الحربي"><select name="majorId" required>${majorOptions}</select></label><button class="primary">إضافة</button></form>${adminDirectoryControls()}<div class="admin-record-list admin-doctor-list" role="region" aria-label="قائمة الدكاترة" tabindex="0">${adminDoctorRows()}</div></section><section class="panel" id="admin-users"><h2>إدارة المستخدمين</h2><form id="cloud-user-status"><label>معرّف حساب الطالب<input name="userId" required placeholder="UUID الظاهر مع الطلب"><select name="identityType" aria-label="نوع الحساب"><option value="google">حساب Google</option><option value="guest">جلسة زائر</option></select><select name="status"><option value="banned">حظر</option><option value="restricted">تقييد الإرسال</option><option value="active">فك الحظر أو التقييد</option></select></label><button class="primary">تطبيق</button></form></section><section class="panel moderation-panel" id="admin-pending-doctors"><h2>طلبات إضافة دكتور</h2>${
    !queue
      ? '<p class="muted">جارٍ التحميل…</p>'
      : queue.error
      ? `<p role="alert">${escapeHtml(queue.error)}</p>`
      : queue.doctors.length
      ? queue.doctors.map((d) =>
        `<div class="admin-row"><span>${escapeHtml(d.name)}<small>${
          escapeHtml(
            records.majors.find((m) => m.id === d.major_id)?.name || "",
          )
        } · ${d.identity_type === "guest" ? "زائر" : "الطالب"} ${
          escapeHtml(d.submitted_by || "حساب سابق")
        }</small>${d.requested_course?`<small>طلب من مادة: ${escapeHtml(getStudyPlans().flatMap(p=>p.courses).find(c=>c.id===d.requested_course)?.name||d.requested_course)}</small>`:''}</span><div><button data-cloud-operation="doctor.approve" data-id="${d.id}">قبول</button><button class="danger" data-cloud-operation="doctor.reject" data-id="${d.id}">رفض</button></div></div>`
      ).join("")
      : '<p class="muted">لا توجد طلبات معلّقة.</p>'
  }</section><section class="panel moderation-panel" id="admin-pending-reviews"><h2>مراجعة التقييمات</h2>${
    queue?.reviews?.length
      ? queue.reviews.map((r) =>
        `<div class="moderation-review"><b>${
          escapeHtml(
            allDoctors.find((d) => d.id === r.doctor_id)?.name ||
              queue.doctors.find((d) =>
                d.id === r.doctor_id
              )?.name ||
              "دكتور غير متاح",
          )
        }</b><small>المادة: ${escapeHtml(r.subject)} · ${r.identity_type === "guest" ? "زائر" : "الطالب"} ${
          escapeHtml(r.user_id || "حساب سابق")
        }</small><p class="published-grade pending-review-grade">درجة الطالب في المادة: <b>${Number.isInteger(r.grade)&&r.grade>=0&&r.grade<=100?`${r.grade} / 100`:"لم تُسجّل في التقييم السابق"}</b></p><p>${
          escapeHtml(r.comment)
        }</p>${reviewTagLabels(r.tags)}<span>الشرح ${r.explanation} · التعامل ${r.treatment} · المساعدة ${r.grading}</span><div class="review-tools">${reviewUpdatesReady()?`<button type="button" class="secondary" data-link-review="${r.id}">ربط المادة بمادة موجودة</button>`:''}<button class="secondary" data-cloud-operation="review.approve" data-id="${r.id}">نشر التقييم</button><button class="secondary danger" data-cloud-operation="review.reject" data-id="${r.id}">رفض</button></div></div>`
      ).join("")
      : '<p class="muted">لا توجد تقييمات بانتظار المراجعة.</p>'
  }${reviewRejectionMail.panel()}</section>${institutionAdminPanel(queue)}${communityAdminPanel(queue)}${ambassadorAdminPanel(queue)}<section class="panel ai-diagnostics" id="admin-ai"><h2>حالة مساعد مِعيار</h2><p class="muted">يفحص قراءة أسرار الخادم وقبول المفتاح وتوفر النموذج، دون إرسال سؤال أو عرض المفتاح. حصة التوليد تُفحص عند إرسال سؤال فعلي.</p><button type="button" class="secondary" id="check-ai-connection">فحص ربط المساعد</button><div id="ai-diagnostics-result" class="ai-diagnostics-result" role="status" aria-live="polite"></div></section></div>`;
}
async function cloudAdminAction(operation, data) {
  const scrollTop = window.scrollY;
  try {
    await api("admin", { operation, ...data });
    if (operation === 'university.delete') {
      await connectCloudAccount(false);
      if (guestProfile?.university_id === data.id) guestProfile = await ensureGuestSession();
    }
    if(operation==='major.delete')await connectCloudAccount(false);
    await Promise.all([refreshCloudCatalogue(), loadCloudQueue(false)]);
    if (operation === 'university.availability' || operation === 'university.enable') await selectNajranAutomatically();
    requestsOwner="";
    document.body.classList.remove("modal-open");
    render();
    window.scrollTo({ top: scrollTop, behavior: "instant" });
    refreshSavedUpdates();
    if(operation==='review.reject'){const details=document.querySelector('#review-rejection-mail');if(details)details.open=true;}
    toast(operation==='review.reject'?'رُفض التقييم وحُفظ السبب. يمكنك متابعة حالة البريد في رسائل أسباب الرفض.':'تم حفظ التغيير في المنصة.');
    return true;
  } catch (error) {
    const formError = document.querySelector('#delete-operation-error,#request-rejection-error,#doctor-rename-error');
    if (formError) formError.textContent = error.message;
    toast(error.message);
    return false;
  }
}
function bindCloudAdmin() {
  if (!cloudMe?.isAdmin) return;
  document.querySelector('#retry-admin-tools')?.addEventListener('click',()=>{ensureAdminTools();render();});
  if (!studyEditor) return;
  const initialized=new Set(),tools={'study-editor':()=>studyEditor.bind(),'admin-study-import':()=>studyImport.bind(),'published-review-management':()=>publishedReviews.bind(),'file-management':()=>fileManager.bind()};
  adminWorkspace.mount(document.querySelector('#admin-panel-source'),{queue:cloudQueue,catalogue:cloudCatalogue,onPanelShown:id=>{if(!initialized.has(id)){initialized.add(id);tools[id]?.();}}});
  bindInstitutionMail({api,refresh:async()=>{await loadCloudQueue(false);render();}});
  const key = `miyar-admin-selections-${cloudMe.id}`;
  const stored = readJSON(key, {});
  const selections = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  for (const selector of ["#cloud-add-college [name=universityId]", "#cloud-add-major [name=collegeId]", "#cloud-add-doctor [name=majorId]", "#bulk-doctors [name=major]"]) {
    const select = document.querySelector(selector);
    if (!select) continue;
    const value = selections[selector];
    if ([...select.options].some((option) => option.value === String(value))) select.value = String(value);
    else delete selections[selector];
    select.addEventListener("change", () => {
      selections[selector] = select.value;
      storage.setItem(key, JSON.stringify(selections));
    });
  }
  storage.setItem(key, JSON.stringify(selections));
  document.querySelector("#refresh-cloud-admin")?.addEventListener(
    "click",
    () => loadCloudQueue(),
  );
  for (
    const [selector, operation] of [
      ["#cloud-add-university", "university.add"],
      ["#cloud-add-college", "college.add"],
      ["#cloud-add-major", "major.add"],
      ["#cloud-add-doctor", "doctor.add"],
      ["#cloud-user-status", "user.status"],
    ]
  ) {
    document.querySelector(selector)?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const values = Object.fromEntries(new FormData(e.target));
      for (const field of ["collegeId", "majorId", "universityId"]) {
        if (field in values) values[field] = Number(values[field]);
      }
      const button = e.target.querySelector("button");
      button.disabled = true;
      const saved = await cloudAdminAction(operation, values);
      button.disabled = false;
      if (saved && ["university.add", "college.add", "major.add", "doctor.add"].includes(operation)) {
        document.querySelector(`${selector} [name=name]`)?.focus({ preventScroll: true });
      }
    });
  }
  bindAdminDirectory();
  doctorScopeRemoval.bind();
  reviewRejectionMail.bind();
  bindAmbassadorAdmin();
  document.querySelector('#check-ai-connection')?.addEventListener('click', async (event) => {
    const button = event.currentTarget, result = document.querySelector('#ai-diagnostics-result');
    button.disabled = true; result.textContent = 'جارٍ فحص إعدادات المساعد والاتصال بالمزود…';
    try {
      const diagnostic = await api('admin', { operation: 'ai.check' });
      if (result.isConnected) {
        result.textContent = `${diagnostic.message}${diagnostic.provider ? '\nالمزود: ' + diagnostic.provider : ''}${diagnostic.model ? '\nالنموذج: ' + diagnostic.model : ''}`;
        result.dataset.state = diagnostic.status;
      }
    } catch (error) { if (result.isConnected) result.textContent = error.message; }
    finally { button.disabled = false; }
  });
  bindCloudOperations();
}
function openDoctorRename(id) {
  const doctor = cloudCatalogue?.doctors.find((item) => item.id === id);
  if (!doctor) return;
  modal("تعديل اسم الدكتور", `<form id="doctor-rename-form">
    <label>الاسم الثلاثي<input name="name" value="${escapeHtml(doctor.name)}" minlength="8" maxlength="100" required></label>
    <p class="form-error" id="doctor-rename-error" role="alert"></p>
    <button type="submit" class="primary">حفظ الاسم</button>
  </form>`);
  const form = document.querySelector("#doctor-rename-form");
  const button = form.querySelector("button");
  form.elements.name.select();
  form.onsubmit = async (event) => {
    event.preventDefault();
    button.disabled = true;
    form.querySelector(".form-error").textContent = "";
    await cloudAdminAction("doctor.rename", { id, name: form.elements.name.value });
    if (button.isConnected) button.disabled = false;
  };
}
function openDoctorDean(id){
  const doctor=cloudCatalogue?.doctors.find(d=>d.id===id);if(!doctor)return;
  const major=cloudCatalogue.majors.find(m=>m.id===doctor.major_id);
  const university=doctor.university_id||cloudCatalogue.colleges.find(c=>c.id===major?.college_id)?.university_id;
  const colleges=cloudCatalogue.colleges.filter(c=>c.university_id===university);
  modal('منصب عميد الكلية',`<form id="doctor-dean-form"><p>${escapeHtml(doctor.name)}</p><label>الكلية<select name="collegeId" required><option value="">اختر الكلية</option>${colleges.map(c=>`<option value="${c.id}" ${c.id===doctor.office_college_id?'selected':''}>${escapeHtml(c.name)}</option>`).join('')}</select></label><p class="form-error" role="alert"></p><button type="submit" class="primary">حفظ منصب عميد الكلية</button>${doctor.office_role==='dean'?'<button type="button" class="secondary" id="remove-dean-office">إزالة منصب العميد</button>':''}</form>`);
  const form=document.querySelector('#doctor-dean-form');
  async function save(data){const button=form.querySelector('[type=submit]');button.disabled=true;const ok=await cloudAdminAction('doctor.office',{id,...data});if(!ok&&form.isConnected){button.disabled=false;form.querySelector('.form-error').textContent='تعذّر حفظ المنصب. تحقق من الكلية وحاول مجددًا.';}}
  form.onsubmit=event=>{event.preventDefault();save({role:'dean',collegeId:Number(new FormData(form).get('collegeId'))});};
  form.querySelector('#remove-dean-office')?.addEventListener('click',()=>save({role:null}));
}
function bindCloudOperations(root = document) {
  root.querySelectorAll('[data-link-review]').forEach(button=>button.onclick=()=>reviewLinker?.open(Number(button.dataset.linkReview)));
  root.querySelectorAll("[data-cloud-operation]").forEach((b) =>
    b.onclick = () => {
      const operation = b.dataset.cloudOperation;
      const data = { id: Number(b.dataset.id) };
      if(operation==='review.reject'&&cloudCatalogue?.features?.reviewRejectionEmail!==true){toast('حدّث الصفحة لتفعيل رفض التقييم مع إرسال السبب.');return;}
      if(operation==='major.delete'){
        b.disabled=true;
        openMajorRemoval({id:data.id,api,modal,remove:values=>cloudAdminAction('major.delete',values),ownerKey:()=>googleSession?.user.id||''}).finally(()=>{if(b.isConnected)b.disabled=false;});
        return;
      }
      if(operation==='doctor.head'){
        const doctor=cloudCatalogue?.doctors.find(d=>d.id===data.id);
        b.disabled=true;cloudAdminAction('doctor.office',{id:data.id,role:doctor?.office_role==='head'?null:'head'}).finally(()=>b.disabled=false);return;
      }
      if (operation === "doctor.rename") { openDoctorRename(data.id); return; }
      if(operation==='doctor.dean'){openDoctorDean(data.id);return;}
      if (operation === "doctor.verify") {
        data.verified = b.dataset.verified === "true";
      }
      if (["review.reject", "doctor.reject", "edit.reject", "catalogue.reject", "institution.reject"].includes(operation)) {
        rejectionForm(operation, data.id);
      } else if (operation.endsWith(".delete")) {
        const university = operation === 'university.delete' ? cloudCatalogue?.universities?.find((item) => item.id === data.id) : null;
        modal(
          university ? "تأكيد حذف الجامعة" : "تأكيد الإزالة",
          `${university ? `<p>هل تريد حذف <strong>${escapeHtml(university.name)}</strong> من مِعيار؟</p><p class="muted">تُحفظ الحسابات والتقييمات، ويُطلب من الحسابات والزوار المرتبطين بها اختيار جامعة أخرى. يتطلب وجود كليات أو سجل طلبات أو صلاحيات سفراء معالجة الارتباطات أولًا. حذف الجامعة نهائي.</p>` : '<p class="muted">هل تريد إزالة هذا السجل من المنصة؟ الكليات والتخصصات المرتبطة بسجلات أخرى لا تُحذف.</p>'}<p class="form-error" id="delete-operation-error" role="alert"></p><button class="primary" id="confirm-cloud-delete">${university ? 'تأكيد الحذف' : 'تأكيد الإزالة'}</button>`,
        );
        document.querySelector("#confirm-cloud-delete").onclick = async () => {
          const button = document.querySelector("#confirm-cloud-delete");
          button.disabled = true;
          document.querySelector('#delete-operation-error,#request-rejection-error').textContent = '';
          const deleted = await cloudAdminAction(operation, data);
          if (!deleted && button.isConnected) button.disabled = false;
        };
      } else {
        b.disabled = true;
        cloudAdminAction(operation, data).finally(() => b.disabled = false);
      }
    }
  );
}

function syncComparisonButtons(){
 document.querySelectorAll('[data-compare]').forEach(button=>{
  const id=Number(button.dataset.compare),selected=compareIds.includes(id),name=doctors.find(d=>d.id===id)?.name||'';
  button.setAttribute('aria-pressed',String(selected));button.classList.toggle('is-compared',selected);
  button.innerHTML=ic('compare')+(button.hasAttribute('data-compare-icon')?'<span>قارن الدكتور</span>':selected?' مضاف للمقارنة':' قارن الدكتور');
  button.setAttribute('aria-label',`${selected?'إزالة من المقارنة':'قارن الدكتور'}: ${name}`);button.title=selected?'إزالة من المقارنة':'قارن الدكتور';
 });
}
function toggleComparison(id){
 if(compareIds.includes(id))compareIds=compareIds.filter(value=>value!==id);
 else if(compareIds.length<3)compareIds.push(id);
 else return toast('يمكنك مقارنة ثلاثة دكاترة كحد أقصى.');
 syncComparisonButtons();updateComparison();
}
function updateComparison() {
  const root = document.querySelector('#comparison-root');
  if (!root) return;
  compareIds = compareIds.filter((id) => doctors.some((doctor) => doctor.id===id));
  root.innerHTML = compareIds.length ? `<section class="comparison-bar" aria-label="مقارنة الدكاترة"><span aria-live="polite">${compareIds.length} / 3 دكاترة للمقارنة</span><button class="primary" id="compare-now" ${compareIds.length<2?'disabled':''}>عرض المقارنة</button><button class="icon-btn" id="compare-clear" aria-label="مسح المقارنة">${ic('close')}</button></section>` : '';
  root.querySelector('#compare-now')?.addEventListener('click',showComparison);
  root.querySelector('#compare-clear')?.addEventListener('click',()=>{
    compareIds=[];
    syncComparisonButtons();
    updateComparison();
  });
}
function showComparison() {
  const selected=compareIds.map((id)=>doctors.find((doctor)=>doctor.id===id)).filter(Boolean);
  if(selected.length<2)return;
  const labels=['الشرح','التعامل','المساعدة بالدرجات','عدد التقييمات'];
  modal('مقارنة الدكاترة',`<p class="muted">المؤشرات من تقييمات الطلاب المنشورة، وليست ضمانًا لتجربتك الشخصية.</p><div class="comparison-table-wrap"><table class="comparison-table"><caption>مقارنة مؤشرات الدكاترة</caption><thead><tr><th scope="col">المؤشر</th>${selected.map((doctor)=>`<th scope="col">${escapeHtml(doctor.name)}<small>${escapeHtml(doctor.major)}</small></th>`).join('')}</tr></thead><tbody>${labels.map((label,index)=>`<tr><th scope="row">${label}</th>${selected.map((doctor)=>`<td>${index===3?doctor.count:doctor.count?`${Number(doctor.scores?.[index]||0)} / 100`:'بدون تقييم'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
}
async function submitCommunityForm(form,action,payload,message) {
  const button=form.querySelector('[type=submit]');button.disabled=true;
  try {
    if(action.startsWith('guest.')){
      guestProfile=await ensureGuestSession();
      const university=currentUniversityId();
      if(action==='guest.doctor.request'&&university&&guestProfile.university_id!==university)guestProfile=await api('guest.university',{universityId:university});
    }
    const result=await api(action,payload);
    requestsOwner="";
    if(form.isConnected) modal('تم استلام طلبك',`<div class="community-success">${ic('check')}<p>${escapeHtml(action.endsWith('doctor.request')&&result.existing?(result.status==='approved'?'الدكتور موجود بالفعل. يمكنك البحث عنه في التقييمات.':result.status==='pending'?'يوجد طلب سابق لإضافة هذا الدكتور قيد المراجعة.':'للدكتور سجل سابق غير متاح حاليًا. تواصل مع الإدارة لمراجعته.'):message)}</p></div>`);
  } catch(error) { if(form.isConnected) form.querySelector('.form-error').textContent=error.message; }
  finally {button.disabled=false;}
}
function institutionRequestForm(prefill={}){
 if(!configured||cloudStatus!=='ready'){toast('انتظر اكتمال تحميل المنصة ثم أعد المحاولة.');return;}
 openInstitutionRequest({modal,catalogue:cloudCatalogue,selectedUniversityId:currentUniversityId(),prefill,email:googleSession?.user.email||'',submit:(form,payload)=>submitCommunityForm(form,googleSession?'institution.request':'guest.institution.request',payload,'وصل طلبك للإدارة. نستخدم بريدك للتواصل معك، وتصبح الجامعة متاحة بعد اعتمادها وتفعيلها.')});
}
function requestDoctorForm(context={}) {
 if(configured&&cloudStatus!=='ready'){toast('انتظر اكتمال تحميل المنصة ثم أعد المحاولة.');return;}
 reviewForm(null,false,context.course||context.name?context:null);
}

const reviewStatus={published:'منشور',pending:'قيد المراجعة',rejected:'لم يُنشر'};
async function myReviews(doctorId) {
  if(!configured)return;
  if(googleSession&&!requireCloudAccount(()=>myReviews(doctorId)))return;
  if(!googleSession&&!guestProfile)return;
  modal('تقييماتي وطلبات التعديل','<p data-mine-loading>جارٍ تحميل تقييماتك…</p>');
  const loading=document.querySelector('[data-mine-loading]');
  try {
    const rows=await api(googleSession?'mine':'guest.mine');if(!loading.isConnected)return;
    const list=doctorId?rows.filter((row)=>row.doctor_id===doctorId):rows;
    modal('تقييماتي وطلبات التعديل',`<p class="muted">التعديل يُرسل للإدارة، ويظل تقييمك المنشور كما هو حتى الموافقة.</p>${list.length?list.map((row)=>`<article class="my-review"><h3>${escapeHtml(row.doctor_name)}</h3><b>${escapeHtml(row.subject)}</b><p>${escapeHtml(row.comment)}</p>${reviewTagLabels(row.tags)}<small>تاريخ التقييم: ${reviewDate(row.created_at)}</small><small>${reviewStatus[row.status]||''}${row.edit_status==='pending'?' · طلب تعديل قيد المراجعة':row.edit_status==='rejected'?' · رُفض طلب التعديل السابق':row.edit_status==='approved'?' · تمت الموافقة على التعديل':''}</small>${row.rejection_reason?`<p class="decision-reason">سبب الرفض: ${escapeHtml(row.rejection_reason)}</p>`:''}${row.status==='published'?`<button class="secondary" data-edit-review="${row.id}" ${row.edit_status==='pending'?'disabled':''}>${row.edit_status==='pending'?'التعديل بانتظار الإدارة':'طلب تعديل التقييم'}</button>`:''}</article>`).join(''):'<p class="empty">لا توجد تقييمات لك في جامعتك الحالية.</p>'}`);
    document.querySelectorAll('[data-edit-review]').forEach((button)=>button.onclick=()=>editReview(list.find((row)=>row.id===Number(button.dataset.editReview))));
  } catch(error) {if(loading.isConnected)modal('تعذّر تحميل تقييماتك',`<p role="alert">${escapeHtml(error.message)}</p>`);}
}
function editReview(row, pledged = false) {
  if(!row)return;
  if(!pledged){reviewPledge(()=>editReview(row,true));return;}
  modal('طلب تعديل التقييم',`<p>سيبقى التقييم القديم ظاهرًا حتى توافق الإدارة على التعديل الجديد.</p><form id="edit-review-form"><label>المادة<input name="subject" readonly required minlength="2" maxlength="120" value="${escapeHtml(row.subject)}"></label>${['الشرح','التعامل','المساعدة بالدرجات'].map((label,index)=>`<label class="slider-label"><span>${label}<output>${row[['explanation','treatment','grading'][index]]}</output></span><input aria-label="${label}" name="score${index}" type="range" min="0" max="100" value="${row[['explanation','treatment','grading'][index]]}" style="--range-color:${scoreColor(Number(row[['explanation','treatment','grading'][index]]))}"></label>`).join('')}${ratingTagPicker(row.tags)}<label>التعليق الجديد (اختياري)<textarea name="comment" maxlength="600" rows="4">${escapeHtml(row.comment)}</textarea></label><p class="form-error" role="alert"></p><button class="primary" type="submit">إرسال التعديل للمراجعة</button></form>`);
  bindRatingTags(document.querySelector("#edit-review-form"));
  document.querySelectorAll('#edit-review-form input[type=range]').forEach((input)=>input.oninput=()=>{input.closest('label').querySelector('output').textContent=input.value;input.style.setProperty('--range-color',scoreColor(Number(input.value)));});
  document.querySelector('#edit-review-form').onsubmit=(event)=>{
    event.preventDefault();const form=event.target;const data=new FormData(form);
    submitCommunityForm(form,googleSession?'edit':'guest.edit',{review:row.id,subject:data.get('subject'),comment:data.get('comment'),tags:chosenRatingTags(form),pledged:true,scores:[0,1,2].map((index)=>Number(data.get('score'+index)))},'وصل طلب التعديل. يبقى تقييمك القديم كما هو إلى أن توافق الإدارة على البديل.');
  };
}
function reportReview(id) {
  if(!requireCloudAccount(()=>reportReview(id)))return;
  modal('الإبلاغ عن تقييم',`<form id="report-review-form"><p>يصل البلاغ إلى الإدارة للمراجعة، ولا يحذف التقييم تلقائيًا.</p><label>سبب البلاغ<select name="reason" required><option value="abuse">إساءة أو تجريح</option><option value="personal">معلومات شخصية</option><option value="irrelevant">محتوى غير مرتبط بالتجربة</option></select></label><label>تفاصيل إضافية (اختياري)<textarea name="details" rows="3" maxlength="600"></textarea></label><p class="form-error" role="alert"></p><button class="primary" type="submit">إرسال البلاغ</button></form>`);
  document.querySelector('#report-review-form').onsubmit=(event)=>{event.preventDefault();const data=new FormData(event.target);submitCommunityForm(event.target,'report',{review:id,reason:data.get('reason'),details:data.get('details')},'وصل بلاغك إلى الإدارة لمراجعة التقييم.');};
}
function communityAdminPanel(queue) {
  const edits=queue?.edits||[],reports=queue?.reports||[];
  const scores=(row,prefix='')=>`${row[prefix+'explanation']} · ${row[prefix+'treatment']} · ${row[prefix+'grading']}`;
  const reasons={abuse:'إساءة',personal:'معلومات شخصية',irrelevant:'محتوى غير مرتبط'};
  return `<section class="panel community-admin-panel" id="admin-review-edits"><h2>طلبات تعديل التقييمات</h2><p class="muted">موافقتك تستبدل المحتوى المنشور بالجديد. الرفض يُبقي القديم.</p>${edits.length?edits.map((edit)=>`<article class="moderation-review"><h3>${escapeHtml(edit.doctor_name)}</h3><div class="edit-diff"><div><b>التقييم الحالي · ${escapeHtml(edit.old_subject)}</b><p>${escapeHtml(edit.old_comment)}</p>${reviewTagLabels(edit.old_tags)}<small>الشرح · التعامل · الدرجات: ${scores(edit,'old_')}</small></div><div><b>التعديل المقترح · ${escapeHtml(edit.subject)}</b><p>${escapeHtml(edit.comment)}</p>${reviewTagLabels(edit.tags)}<small>الشرح · التعامل · الدرجات: ${scores(edit)}</small></div></div><div class="review-tools"><button class="primary" data-cloud-operation="edit.approve" data-id="${edit.id}">موافقة واستبدال القديم</button><button class="secondary danger" data-cloud-operation="edit.reject" data-id="${edit.id}">رفض التعديل</button></div></article>`).join(''):'<p class="muted">لا توجد طلبات تعديل معلّقة.</p>'}</section><section class="panel community-admin-panel" id="admin-review-reports"><h2>بلاغات التقييمات</h2>${reports.length?reports.map((report)=>`<article class="moderation-review"><h3>${escapeHtml(report.doctor_name)}</h3><b>${reasons[report.reason]||''} · ${escapeHtml(report.subject)}</b><p>${escapeHtml(report.comment)}</p>${report.details?`<p class="muted">تفاصيل البلاغ: ${escapeHtml(report.details)}</p>`:''}<div class="review-tools"><button class="secondary danger" data-cloud-operation="report.remove" data-id="${report.id}">إخفاء التقييم</button><button class="secondary" data-cloud-operation="report.dismiss" data-id="${report.id}">رفض البلاغ وإبقاء التقييم</button></div></article>`).join(''):'<p class="muted">لا توجد بلاغات معلّقة.</p>'}</section>`;
}
function bookmarkKey(){return 'miyar-bookmark-times-'+(googleSession?.user.id||'guest');}
function bookmarkTimes(){const value=readJSON(bookmarkKey(),{});return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}
function seenKey(){return 'miyar-seen-publications-'+(googleSession?.user.id||'guest');}
function seenPublications(){const value=readJSON(seenKey(),[]);return Array.isArray(value)?value:[];}
function notificationOwner(){return `${googleSession?.user.id||''}:${cloudMe?.university_id||''}`;}
function notificationBadge(){const count=savedUpdates.length+requestUpdates.length;return noticeOwner===notificationOwner()&&count?`<span class="notification-badge">${Math.min(count,99)}</span>`:'';}
function updateNotificationBadge(){const button=document.querySelector('#notice');if(button){button.querySelectorAll('em,.notification-badge').forEach((element)=>element.remove());button.insertAdjacentHTML('beforeend',notificationBadge());}}
let updatesRequest=null,updatesOwner='',notificationError='';
async function refreshSavedUpdates(){
  if(!configured||!googleSession||!cloudMe?.university_id){savedUpdates=[];requestUpdates=[];noticeOwner='';updateNotificationBadge();return;}
  const owner=notificationOwner();
  if(updatesRequest&&updatesOwner===owner)return updatesRequest;
  if(noticeOwner!==owner){savedUpdates=[];requestUpdates=[];noticeOwner=owner;updateNotificationBadge();}
  updatesOwner=owner;
  const times=bookmarkTimes();
  for(const id of saved) if(!times[id])times[id]=new Date().toISOString();
  storage.setItem(bookmarkKey(),JSON.stringify(times));
  const seen=new Set(seenPublications());
  updatesRequest=(async()=>{
    await Promise.resolve();
    try{
      const watched=saved.filter((id)=>doctors.some((doctor)=>doctor.id===id));
      const batches=Array.from({length:Math.ceil(watched.length/100)},(_,index)=>watched.slice(index*100,(index+1)*100));
      const [publications, decisions]=await Promise.all([Promise.all(batches.map((batch)=>api('notifications',{doctors:batch}))),api('request.updates')]);
      const rows=publications.flat();
      if(owner!==notificationOwner())return;
      savedUpdates=(Array.isArray(rows)?rows:[]).filter((row)=>saved.includes(row.doctor_id)&&Date.parse(row.published_at)>Date.parse(times[row.doctor_id])&&!seen.has(row.review_id));
      const seenDecisions=new Set(readJSON(decisionSeenKey(),[]));
      requestUpdates=(Array.isArray(decisions)?decisions:[]).filter((decision)=>!seenDecisions.has(decision.id));
      notificationError='';updateNotificationBadge();
    }catch(error){if(owner===notificationOwner())notificationError=error.message;}
    finally{if(updatesOwner===owner)updatesRequest=null;}
  })();
  return updatesRequest;
}
async function openNotifications(){
  if(!googleSession){openGoogleMessage();return;}
  if(updatesRequest) await updatesRequest;
  await refreshSavedUpdates();
  const count=savedUpdates.length+requestUpdates.length;
  modal('الإشعارات',`${notificationError?`<p role="alert">${escapeHtml(notificationError)}</p><button class="secondary" id="retry-notifications">إعادة المحاولة</button>`:''}${count?`${requestUpdates.map((request)=>`<button class="notification-row" data-open-requests><span>طلب ${escapeHtml(requestKindName(request))} ${escapeHtml(request.title)} · ${request.status==='approved'?'تمت الموافقة':'تم الرفض'}${request.reason?`<small>السبب: ${escapeHtml(request.reason)}</small>`:''}</span>${ic('arrow')}</button>`).join('')}${savedUpdates.map((row)=>`<button class="notification-row" data-notice-doctor="${row.doctor_id}"><span>تقييم جديد: ${escapeHtml(row.doctor_name)}</span><small>${new Date(row.published_at).toLocaleDateString('ar-u-nu-latn')}</small>${ic('arrow')}</button>`).join('')}<button class="secondary" id="read-notifications">تحديد الكل كمقروء</button>`:'<p class="empty">لا توجد تقييمات جديدة لدكاترتك المحفوظين حتى الآن.</p><p class="muted">ستظهر هنا أيضًا قرارات الإدارة بشأن طلباتك.</p>'}`);
  document.querySelectorAll('[data-notice-doctor]').forEach((button)=>button.onclick=()=>cloudDoctorDetail(Number(button.dataset.noticeDoctor)));
  document.querySelectorAll('[data-open-requests]').forEach((button)=>button.onclick=openRequests);
  document.querySelector('#retry-notifications')?.addEventListener('click',openNotifications);
  document.querySelector('#read-notifications')?.addEventListener('click',()=>{
    storage.setItem(seenKey(),JSON.stringify([...new Set([...seenPublications(),...savedUpdates.map((row)=>row.review_id)])].slice(-1000)));
    storage.setItem(decisionSeenKey(),JSON.stringify([...new Set([...readJSON(decisionSeenKey(),[]),...requestUpdates.map((request)=>request.id)])].slice(-1000)));
    savedUpdates=[];requestUpdates=[];updateNotificationBadge();openNotifications();
  });
}
function summaryPanel(summary){
 if(!summary||!Array.isArray(summary.themes))return '';
 const count=Number(summary.reviewCount||0),total=Number(summary.totalPublished||0);
 return `<section class="doctor-summary"><h3>ملخص تجربة الدكتور</h3><p class="muted">${total>count?`يستند إلى أحدث ${count} تقييمات من أصل ${total}`:`يستند إلى ${count} تقييمات منشورة`} · أوصاف متكررة في التجارب</p>${summary.insufficient?'<p>نحتاج ثلاث تجارب منشورة على الأقل لإظهار ملخص.</p>':summary.themes.length?`<div class="summary-themes">${summary.themes.map((theme)=>`<span>${escapeHtml(theme.label)}<small>وردت في ${Number(theme.count)} تقييمات</small></span>`).join('')}</div>`:'<p>لا توجد عبارات متكررة بما يكفي لإظهار نقاط واضحة حتى الآن.</p>'}</section>`;
}
function decisionSeenKey(){return 'miyar-seen-decisions-'+(googleSession?.user.id||'guest');}
function requestsPage(){
 if(!googleSession)return '<div class="page-title"><h1>متابعة طلباتي</h1><p>سجّل الدخول لمتابعة طلباتك وقرارات الإدارة.</p><button class="primary" id="requests-login">الدخول باستخدام Google</button></div>';
 const statuses={pending:'قيد المراجعة',approved:'تمت الموافقة',rejected:'تم الرفض',archived:'غير متاح'};
 const own=requestsOwner===googleSession.user.id?myRequestsData:[];
 return `<div class="page-title"><h1>متابعة طلباتي</h1><p>طلبات الإضافة والتعديل وتصحيح البيانات، مع حالة كل طلب وسبب القرار.</p><button class="secondary" id="requests-refresh">تحديث الطلبات</button></div>${requestsLoading?'<p role="status">جارٍ تحميل طلباتك…</p>':requestsError?`<p role="alert">${escapeHtml(requestsError)}</p>`:own.length?`<div class="request-history">${own.map((request)=>`<article class="panel request-history-card"><span class="request-status" data-status="${escapeHtml(request.status)}">${statuses[request.status]||''}</span><h2>طلب ${escapeHtml(requestKindName(request))}</h2><h3>${escapeHtml(request.title)}</h3><p>${escapeHtml(request.university||'')}</p><small>أُرسل ${new Date(request.created_at).toLocaleDateString('ar-u-nu-latn')}${request.decided_at?` · القرار ${new Date(request.decided_at).toLocaleDateString('ar-u-nu-latn')}`:''}</small>${request.reason?`<p class="decision-reason">سبب القرار: ${escapeHtml(request.reason)}</p>`:request.status==='rejected'?'<p class="muted">لم يُسجّل سبب لهذا القرار السابق.</p>':''}</article>`).join('')}</div>`:'<p class="empty">لم ترسل طلبات حتى الآن.</p>'}`;
}
async function loadMyRequests(){
 if(!googleSession||requestsLoading)return;
 const owner=googleSession.user.id;
 requestsLoading=true;requestsError='';
 if(requestsOwner!==owner)myRequestsData=[];
 try{const rows=await api('requests');if(googleSession?.user.id===owner){myRequestsData=Array.isArray(rows)?rows:[];requestsOwner=owner;}}
 catch(error){if(googleSession?.user.id===owner){requestsError=error.message;requestsOwner=owner;}}
 finally{requestsLoading=false;if(page==='requests'&&!document.querySelector('.modal-backdrop'))render();}
}
function openRequests(){
 if(!googleSession){openGoogleMessage();return;}
 document.body.classList.remove('modal-open');setPage('requests');render();loadMyRequests();
}
function rejectionForm(operation,id){
 modal('سبب رفض الطلب',`<form id="request-rejection-form"><p>${operation==='review.reject'?'يُحفظ السبب في تقييمات الطالب، ويُرسل إلى البريد الموثّق لحسابه إن كان متاحًا.':'سيظهر السبب لصاحب الطلب مع قرار الرفض.'}</p><label>سبب الرفض<textarea name="reason" minlength="3" maxlength="300" rows="4" required placeholder="اكتب سببًا واضحًا يساعد الطالب على تصحيح طلبه"></textarea></label><p class="form-error" id="request-rejection-error" role="alert"></p><button type="submit" class="primary">تأكيد الرفض وإرسال السبب</button></form>`);
 document.querySelector('#request-rejection-form').onsubmit=async(event)=>{event.preventDefault();const button=event.target.querySelector('button');if(button.disabled)return;button.disabled=true;await cloudAdminAction(operation,{id,reason:new FormData(event.target).get('reason')});button.disabled=false;};
}
const proposalNames = {
 'doctor.add':'إضافة دكتور','college.add':'إضافة كلية','major.add':'إضافة تخصص',
 'doctor.correct':'تصحيح بيانات دكتور','college.correct':'تصحيح بيانات كلية','major.correct':'تصحيح بيانات تخصص',
};
function requestKindName(request) {
 return request.kind==='institution'?'إضافة جامعة أو كلية':request.kind==='catalogue'?(proposalNames[request.proposal_kind]||'تحديث بيانات الدليل'):request.kind==='doctor'?'إضافة دكتور':'تعديل تقييم';
}
function doctorCorrectionForm(id) {
 if(!requireCloudAccount(()=>doctorCorrectionForm(id)))return;
 const doctor=doctors.find((item)=>item.id===id);
 if(!doctor){toast('الدكتور غير متاح في جامعتك الحالية.');return;}
 modal('اقتراح تصحيح بيانات الدكتور',`<p>صحّح الاسم أو التخصص. تبقى البيانات الحالية كما هي حتى تعتمد الإدارة طلبك.</p><form id="doctor-correction-form"><label>اسم الدكتور الثلاثي<input name="name" value="${escapeHtml(doctor.name)}" minlength="8" maxlength="100" required></label><label>الكلية والتخصص<select name="parentId" required>${studentMajors().map((major)=>`<option value="${major.id}" ${major.id===doctor.major_id?'selected':''}>${escapeHtml(major.name)} · ${escapeHtml(cloudCatalogue.colleges.find((college)=>college.id===major.college_id)?.name||'')}</option>`).join('')}</select></label><label>توضيح التصحيح (اختياري)<textarea name="details" rows="3" maxlength="600" placeholder="اشرح الخطأ والمعلومة الصحيحة دون إضافة بيانات شخصية"></textarea></label><p class="form-error" role="alert"></p><button class="primary" type="submit">إرسال التصحيح للمراجعة</button></form>`);
 document.querySelector('#doctor-correction-form').onsubmit=(event)=>{
  event.preventDefault();const form=event.target,data=new FormData(form);
  submitCommunityForm(form,'doctor.correction',{targetId:id,name:data.get('name'),parentId:Number(data.get('parentId')),details:data.get('details')},'وصل اقتراح التصحيح. يمكنك متابعة حالته وسبب القرار في «متابعة طلباتي».');
 };
}
function ambassadorPage() {
 const ids=staffUniversityIds(cloudMe,cloudCatalogue);
 if(!configured||!googleSession||!ids.length)return '<div class="empty">مساحة الفريق متاحة للحسابات التي تعيّنها الإدارة. أعد تسجيل الدخول إذا مُنحت الصلاحية حديثًا.</div>';
 const universities=(cloudCatalogue?.universities||[]).filter((university)=>ids.includes(university.id));
 const stored=readJSON('miyar-ambassador-context-'+cloudMe.id,{});
 const context=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
 if(!universities.some((university)=>university.id===Number(context.university)))context.university=universities[0]?.id;
 if(!proposalNames[context.kind])context.kind='doctor.add';
 return `<div class="page-title"><div class="eyebrow">سفراء مِعيار</div><h1>مساحة الفريق</h1><p>ساهم في ترتيب دليل جامعتك. جميع الإضافات والتصحيحات تُراجعها الإدارة قبل النشر.</p><div class="directory-actions" role="group" aria-label="إجراءات دليل الدكاترة" tabindex="0"><button class="secondary" id="ambassador-refresh">تحديث الصلاحيات والبيانات</button><button class="secondary" id="ambassador-requests">متابعة مقترحاتي</button></div></div><section class="panel ambassador-workspace"><h2>إضافة أو تصحيح بيانات</h2><div class="form-grid"><label>الجامعة<select id="ambassador-university">${universities.map((university)=>`<option value="${university.id}" ${university.id===Number(context.university)?'selected':''}>${escapeHtml(university.name)}</option>`).join('')}</select></label><label>نوع المقترح<select id="ambassador-kind">${Object.entries(proposalNames).map(([kind,label])=>`<option value="${kind}" ${kind===context.kind?'selected':''}>${label}</option>`).join('')}</select></label></div><p class="muted">لإضافة تخصص أو دكتور إلى قسم جديد، انتظر اعتماد الكلية أو التخصص أولًا. لا تتيح صلاحية السفير نشر التقييمات أو حذف السجلات أو إدارة الحسابات.</p><div id="ambassador-fields"></div></section>`;
}
function bindAmbassadorPage() {
 const root=document.querySelector('#ambassador-fields');
 if(!root||!hasStaffRole(cloudMe))return;
 const university=document.querySelector('#ambassador-university'),kind=document.querySelector('#ambassador-kind');
 const key='miyar-ambassador-context-'+cloudMe.id,stored=readJSON(key,{});
 const context=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
 const save=()=>storage.setItem(key,JSON.stringify({...context,university:Number(university.value),kind:kind.value}));
 const fill=(targetChanged=false)=>{
  const data=cloudCatalogue;
  const colleges=staffColleges(cloudMe,data,Number(university.value));
  const allowedKinds=Object.entries(proposalNames).filter(([name])=>cloudMe?.ambassadorUniversities?.includes(Number(university.value))||name!=='college.add');
  const previousKind=kind.value;kind.innerHTML=allowedKinds.map(([value,label])=>`<option value="${value}">${label}</option>`).join('');
  kind.value=allowedKinds.some(([value])=>value===previousKind)?previousKind:'doctor.add';
  const majors=data.majors.filter((major)=>colleges.some((college)=>college.id===major.college_id));
  const faculty=data.doctors.filter((doctor)=>majors.some((major)=>major.id===doctor.major_id));
  const category=kind.value.split('.')[0],correcting=kind.value.endsWith('.correct');
  const targets=category==='college'?colleges:category==='major'?majors:faculty;
  const target=correcting?targets.find((item)=>item.id===Number(context.target)):null;
  if(!target)context.target='';
  const parents=category==='major'?colleges:category==='doctor'?majors:[];
  const parentName=(item)=>category==='doctor'?`${item.name} · ${colleges.find((college)=>college.id===item.college_id)?.name||''}`:item.name;
  let parent=context.parent;
  if(targetChanged&&target)parent=category==='doctor'?target.major_id:target.college_id;
  if(!parents.some((item)=>item.id===Number(parent)))parent=parents[0]?.id;
  context.parent=parent;
  root.innerHTML=`<form id="ambassador-proposal-form">${correcting?`<label>السجل الحالي<select name="targetId" required><option value="">اختر السجل المطلوب تصحيحه</option>${targets.map((item)=>`<option value="${item.id}" ${target?.id===item.id?'selected':''}>${escapeHtml(item.name)}${category==='doctor'?' · '+escapeHtml(majors.find((major)=>major.id===item.major_id)?.name||''):category==='major'?' · '+escapeHtml(colleges.find((college)=>college.id===item.college_id)?.name||''):''}</option>`).join('')}</select></label>`:''}<label>${category==='doctor'?'اسم الدكتور الثلاثي':category==='college'?'اسم الكلية':'اسم التخصص'}<input name="name" required minlength="${category==='doctor'?8:2}" maxlength="100" value="${escapeHtml(target?.name||'')}"></label>${category!=='college'?`<label>${category==='doctor'?'الكلية والتخصص':'الكلية'}<select name="parentId" required>${parents.length?parents.map((item)=>`<option value="${item.id}" ${item.id===Number(parent)?'selected':''}>${escapeHtml(parentName(item))}</option>`).join(''):'<option value="">لا يوجد قسم معتمد؛ أرسل طلب إضافته أولًا</option>'}</select></label>`:''}<label>تفاصيل المقترح (اختياري)<textarea name="details" rows="3" maxlength="600"></textarea></label><p class="form-error" role="alert"></p><button class="primary" type="submit">إرسال المقترح لاعتماد الإدارة</button></form>`;
  save();
  root.querySelector('[name=targetId]')?.addEventListener('change',(event)=>{context.target=event.target.value;fill(true);});
  root.querySelector('[name=parentId]')?.addEventListener('change',(event)=>{context.parent=event.target.value;save();});
  root.querySelector('form').onsubmit=(event)=>{
   event.preventDefault();const form=event.target,values=new FormData(form);
   submitCommunityForm(form,'ambassador.propose',{kind:kind.value,universityId:Number(university.value),targetId:correcting?Number(values.get('targetId')):null,parentId:category==='college'?null:Number(values.get('parentId')),name:values.get('name'),details:values.get('details')},'وصل مقترحك للإدارة. تبقى البيانات الحالية كما هي حتى الموافقة، وتجد القرار في «متابعة طلباتي».');
  };
 };
 for(const select of [university,kind])select.onchange=()=>{context.target='';context.parent='';fill();};
 fill();
 document.querySelector('#ambassador-requests').onclick=openRequests;
 document.querySelector('#ambassador-refresh').onclick=async(event)=>{
  event.currentTarget.disabled=true;
  try{await Promise.all([connectCloudAccount(false),refreshCloudCatalogue()]);render();}
  catch(error){toast(error.message);if(event.target.isConnected)event.target.disabled=false;}
 };
}
function ambassadorAdminPanel(queue) {
 const records=cloudCatalogue||{universities:[],colleges:[],majors:[]};
 const rows=queue?.catalogueRequests||[],members=queue?.ambassadors||[];
 const parentLabel=(kind,id)=>kind.startsWith('doctor.')?records.majors.find((item)=>item.id===id)?.name||'تخصص غير متاح':kind.startsWith('major.')?records.colleges.find((item)=>item.id===id)?.name||'كلية غير متاحة':'';
 return `${staffAdminPanel(queue,records)}<section class="panel catalogue-moderation" id="admin-proposals"><h2>تصحيحات البيانات ومقترحات السفراء</h2><p class="muted">الموافقة تطبّق التغيير على الدليل. لا تتأثر تقييمات الدكتور أو توثيقه بتصحيح اسمه أو تخصصه.</p><div class="catalogue-proposal-list" role="region" tabindex="0" aria-label="مقترحات تحديث الدليل">${!queue?'<p role="status">جارٍ التحميل…</p>':queue.error?`<p role="alert">${escapeHtml(queue.error)}</p>`:rows.length?rows.map((row)=>`<article class="moderation-review"><h3>${proposalNames[row.kind]||''} · ${escapeHtml(row.name)}</h3><p class="muted">${escapeHtml(row.university)} · ${row.ambassador?'مقترح من الفريق':'تصحيح من طالب'} · ${escapeHtml(row.author_name)}<small>معرّف الحساب: ${escapeHtml(row.account_id)}</small></p><div class="edit-diff">${row.kind.endsWith('.correct')?`<div><b>البيانات عند إرسال الطلب</b><p>${escapeHtml(row.original?.name||'')}</p><small>${escapeHtml(parentLabel(row.kind,row.original?.parent_id))}</small></div>`:''}<div><b>البيانات المقترحة</b><p>${escapeHtml(row.name)}</p><small>${escapeHtml(parentLabel(row.kind,row.parent_id))}</small></div></div>${row.details?`<p>توضيح صاحب الطلب: ${escapeHtml(row.details)}</p>`:''}<div class="review-tools"><button class="primary" data-cloud-operation="catalogue.approve" data-id="${row.id}">اعتماد وتطبيق التغيير</button><button class="secondary danger" data-cloud-operation="catalogue.reject" data-id="${row.id}">رفض مع السبب</button></div></article>`).join(''):'<p class="muted">لا توجد مقترحات بانتظار المراجعة.</p>'}</div></section>`;
}
function universityAvailabilityControls(universities) {
  const najran = onlyNajran();
  const allEnabled = universities.length > 0 && universities.every(university => university.enabled === true);
  return `<p><strong>إتاحة المنصة</strong> · ${najran ? 'جامعة نجران فقط' : allEnabled ? 'جميع الجامعات' : 'جامعات محددة'}</p>
    <div class="university-admin-actions">
      <button type="button" class="secondary" data-university-availability="najran" ${najran ? 'disabled' : ''}>جامعة نجران فقط</button>
      <button type="button" class="secondary" data-university-availability="all" ${allEnabled ? 'disabled' : ''}>تفعيل جميع الجامعات</button>
    </div>`;
}
function bindUniversityActivation(){
 document.querySelectorAll('[data-university-availability]').forEach(button => button.onclick = async () => {
   const actions = [...button.parentElement.querySelectorAll('button:not(:disabled)')];
   actions.forEach(action => { action.disabled = true; });
   await cloudAdminAction('university.availability', {all:button.dataset.universityAvailability === 'all'});
   actions.forEach(action => { action.disabled = false; });
 });
 document.querySelectorAll('[data-university-enable]').forEach(button => button.onclick = () => cloudAdminAction('university.enable', {id:Number(button.dataset.universityEnable), enabled:button.dataset.enabled !== 'true'}));
}
function bindAmbassadorAdmin(){bindStaffAdmin({me:cloudMe,catalogue:cloudCatalogue,onAction:cloudAdminAction,modal,storage});}
async function shareDoctorCard(doctor){
 modal('بطاقة مشاركة الدكتور','<p data-card-loading>جارٍ تجهيز الصورة…</p>');
 const loading=document.querySelector('[data-card-loading]');
 try{
  const major=cloudCatalogue?.majors.find((item)=>item.id===doctor.major_id);
  const college=cloudCatalogue?.colleges.find((item)=>item.id===major?.college_id);
  const university=cloudCatalogue?.universities?.find((item)=>item.id===college?.university_id)?.name||'';
  const card=await createDoctorCard(doctor,Number(document.documentElement.style.getPropertyValue('--brand-hue'))||218,university);
  if(!loading.isConnected)return;
  modal('بطاقة مشاركة الدكتور',`<img class="share-card-preview" src="${card.dataUrl}" alt="بطاقة الدكتور ${escapeHtml(doctor.name)} ومؤشراته وعدد تقييماته"><div class="detail-actions"><a class="primary" id="download-doctor-card" href="${card.dataUrl}" download="miyar-doctor-${doctor.id}.png">حفظ الصورة</a><button class="secondary" id="native-share-card">مشاركة الصورة</button></div><p class="muted">${escapeHtml(card.url)}</p>`);
  if(isNative()){const save=document.querySelector('#download-doctor-card');save.removeAttribute('href');save.removeAttribute('download');save.setAttribute('role','button');save.tabIndex=0;save.onclick=()=>shareNativeCard(card,doctor.name).catch(()=>toast('تعذّر حفظ الصورة. حاول مجددًا.'));}
  document.querySelector('#native-share-card').onclick=async()=>{
   if(isNative()){try{await shareNativeCard(card,doctor.name);}catch{toast('تعذّرت مشاركة الصورة. حاول مجددًا.');}return;}
   const file=new File([card.blob],`miyar-doctor-${doctor.id}.png`,{type:'image/png'});
   try{if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:`مِعيار — ${doctor.name}`,text:card.url});else document.querySelector('#download-doctor-card').click();}
   catch(error){if(error.name!=='AbortError')toast('يمكنك حفظ الصورة ومشاركتها من جهازك.');}
  };
 }catch(error){if(loading.isConnected)modal('تعذّر تجهيز البطاقة',`<p role="alert">${escapeHtml(error.message)}</p>`);}
}
let adminFilters={},adminFiltersOwner='',adminChosen=new Set();
const cleanAdminSearch=(value)=>String(value||'').normalize('NFKD').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase();
function adminFilterKey(){return 'miyar-admin-filters-'+cloudMe.id;}
function initAdminFilters(){
 if(adminFiltersOwner!==cloudMe.id){const stored=readJSON(adminFilterKey(),{});adminFilters=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};adminFiltersOwner=cloudMe.id;adminChosen=new Set();}
 adminFilters.q=typeof adminFilters.q==='string'?adminFilters.q.slice(0,100):'';
 const data=cloudCatalogue;
 if(!data.universities?.some((item)=>String(item.id)===String(adminFilters.university)))adminFilters.university='';
 const colleges=data.colleges.filter((item)=>!adminFilters.university||String(item.university_id)===String(adminFilters.university));
 if(!colleges.some((item)=>String(item.id)===String(adminFilters.college)))adminFilters.college='';
 const collegeIds=new Set(colleges.filter((item)=>!adminFilters.college||String(item.id)===String(adminFilters.college)).map((item)=>item.id));
 if(!data.majors.some((item)=>collegeIds.has(item.college_id)&&String(item.id)===String(adminFilters.major)))adminFilters.major='';
 if(!['verify','unverify','archive'].includes(adminFilters.operation))adminFilters.operation='verify';
}
function adminDoctorRowsData(){
 const data=cloudCatalogue,q=cleanAdminSearch(adminFilters.q);
 return (data?.doctors||[]).filter((doctor)=>{const major=data.majors.find((item)=>item.id===doctor.major_id),college=data.colleges.find((item)=>item.id===major?.college_id);return (!q||cleanAdminSearch(doctor.name).includes(q))&&(!adminFilters.university||String(college?.university_id)===String(adminFilters.university))&&(!adminFilters.college||String(college?.id)===String(adminFilters.college))&&(!adminFilters.major||String(major?.id)===String(adminFilters.major));});
}
function adminDoctorRows(){
 const rows=adminDoctorRowsData();
 adminChosen=new Set([...adminChosen].filter((id)=>rows.some((doctor)=>doctor.id===id)));
 if (!rows.length) return '<p class="empty">لا توجد أسماء مطابقة للفلاتر.</p>';
 return rows.map((doctor) => {
  const isHead = doctor.office_role === "head";
  return `<div class="admin-row">
    <label class="admin-select-doctor">
      <input type="checkbox" data-admin-check="${doctor.id}" aria-label="تحديد ${escapeHtml(doctor.name)}" ${adminChosen.has(doctor.id) ? "checked" : ""}>
      <span>${escapeHtml(doctor.name)} ${doctor.verified ? verifiedBadge : ""} ${officeBadge(doctor)}<small>${escapeHtml(doctor.major)}</small></span>
    </label>
    <div class="admin-office-buttons">
      <button type="button" data-cloud-operation="doctor.rename" data-id="${doctor.id}">تعديل الاسم</button>
      <button type="button" data-cloud-operation="doctor.head" data-id="${doctor.id}" aria-pressed="${isHead}">${isHead ? "إلغاء رئيس قسم" : "رئيس قسم"}</button>
      <button type="button" data-cloud-operation="doctor.dean" data-id="${doctor.id}" aria-pressed="${doctor.office_role === "dean"}">عميد كلية</button>
      ${isHead ? "" : `<button type="button" data-cloud-operation="doctor.verify" data-id="${doctor.id}" data-verified="${!doctor.verified}">${doctor.verified ? "إلغاء التوثيق" : "توثيق"}</button>`}
      <button type="button" class="danger" data-cloud-operation="doctor.delete" data-id="${doctor.id}">إزالة</button>
    </div>
  </div>`;
 }).join("");
}
function adminFilterOptions(field){
 const data=cloudCatalogue;
 let rows=[];
 if(field==='university')rows=data.universities||[];
 if(field==='college')rows=data.colleges.filter((item)=>!adminFilters.university||String(item.university_id)===String(adminFilters.university));
 if(field==='major')rows=data.majors.filter((item)=>{const college=data.colleges.find((c)=>c.id===item.college_id);return (!adminFilters.university||String(college?.university_id)===String(adminFilters.university))&&(!adminFilters.college||String(college?.id)===String(adminFilters.college));});
 return '<option value="">الكل</option>'+rows.map((item)=>`<option value="${item.id}" ${String(adminFilters[field])===String(item.id)?'selected':''}>${escapeHtml(item.name)}${field==='college'?` · ${escapeHtml(data.universities?.find((u)=>u.id===item.university_id)?.name||'')}`:''}</option>`).join('');
}
function adminDirectoryControls(){
 return `<section class="admin-directory-controls"><h3>بحث وإدارة الدكاترة</h3><div class="admin-filter-grid"><label>اسم الدكتور<input id="admin-doctor-search" type="search" maxlength="100" value="${escapeHtml(adminFilters.q)}" placeholder="اكتب اسم الدكتور…"></label>${[['university','الجامعة'],['college','الكلية'],['major','التخصص']].map(([key,label])=>`<label>${label}<select data-admin-filter="${key}">${adminFilterOptions(key)}</select></label>`).join('')}</div><p id="admin-results-count" role="status"></p><div class="admin-bulk-tools"><label class="admin-check-all"><input type="checkbox" id="admin-select-all">تحديد حتى 100 نتيجة</label><span id="admin-selected-count" aria-live="polite"></span><select id="admin-bulk-operation" aria-label="الإجراء الجماعي">${[['verify','توثيق المحددين'],['unverify','إلغاء توثيق المحددين'],['archive','إخفاء المحددين']].map(([value,label])=>`<option value="${value}" ${adminFilters.operation===value?'selected':''}>${label}</option>`).join('')}</select><button class="secondary" id="admin-apply-bulk" type="button">تنفيذ الإجراء</button></div></section>`;
}
function updateAdminSelection(){
 const rows=adminDoctorRowsData();const count=document.querySelector('#admin-selected-count');if(!count)return;
 count.textContent=`${adminChosen.size} محدد`;
 document.querySelector('#admin-results-count').textContent=`${rows.length} دكتور مطابق`;
 document.querySelector('#admin-apply-bulk').disabled=!adminChosen.size;
 const all=document.querySelector('#admin-select-all'),eligible=rows.slice(0,100);
 all.checked=!!eligible.length&&eligible.every((doctor)=>adminChosen.has(doctor.id));all.indeterminate=!!adminChosen.size&&!all.checked;
}
function bindAdminChecks(){
 document.querySelectorAll('[data-admin-check]').forEach((checkbox)=>checkbox.onchange=()=>{const id=Number(checkbox.dataset.adminCheck);if(checkbox.checked){if(adminChosen.size>=100){checkbox.checked=false;toast('الحد الأقصى 100 دكتور في الإجراء الواحد.');return;}adminChosen.add(id);}else adminChosen.delete(id);updateAdminSelection();});
 updateAdminSelection();
}
function refreshAdminDirectory(){
 const root=document.querySelector('.admin-doctor-list');if(!root)return;
 root.innerHTML=adminDoctorRows();root.scrollTop=0;bindCloudOperations(root);bindAdminChecks();
}
function bindAdminDirectory(){
 const search=document.querySelector('#admin-doctor-search');if(!search)return;
 search.oninput=()=>{adminFilters.q=search.value;adminChosen.clear();storage.setItem(adminFilterKey(),JSON.stringify(adminFilters));refreshAdminDirectory();};
 document.querySelectorAll('[data-admin-filter]').forEach((select)=>select.onchange=()=>{
  const field=select.dataset.adminFilter;adminFilters[field]=select.value;
  if(field==='university'){adminFilters.college='';adminFilters.major='';}else if(field==='college')adminFilters.major='';
  initAdminFilters();adminChosen.clear();storage.setItem(adminFilterKey(),JSON.stringify(adminFilters));
  document.querySelectorAll('[data-admin-filter]').forEach((item)=>{item.innerHTML=adminFilterOptions(item.dataset.adminFilter);});refreshAdminDirectory();
 });
 document.querySelector('#admin-bulk-operation').onchange=(event)=>{adminFilters.operation=event.target.value;storage.setItem(adminFilterKey(),JSON.stringify(adminFilters));};
 document.querySelector('#admin-select-all').onchange=(event)=>{adminChosen=event.target.checked?new Set(adminDoctorRowsData().slice(0,100).map((doctor)=>doctor.id)):new Set();document.querySelectorAll('[data-admin-check]').forEach((checkbox)=>checkbox.checked=adminChosen.has(Number(checkbox.dataset.adminCheck)));updateAdminSelection();};
 document.querySelector('#admin-apply-bulk').onclick=()=>{
  const ids=[...adminChosen];if(!ids.length)return;
  const operation=document.querySelector('#admin-bulk-operation').value;
  const labels={verify:'توثيق',unverify:'إلغاء توثيق',archive:'إخفاء'};
  modal('تأكيد الإجراء الجماعي',`<p>سيتم ${labels[operation]} ${ids.length} دكتورًا محددًا.</p>${operation === "unverify" ? '<p class="muted">تبقى علامة التوثيق لرؤساء الأقسام.</p>' : ""}<ul>${adminDoctorRowsData().filter((doctor)=>ids.includes(doctor.id)).slice(0,5).map((doctor)=>`<li>${escapeHtml(doctor.name)}</li>`).join('')}</ul><button class="primary" id="confirm-doctor-bulk">تأكيد التنفيذ</button>`);
  document.querySelector('#confirm-doctor-bulk').onclick=async(event)=>{event.target.disabled=true;const saved=await cloudAdminAction('doctor.bulk',{ids,operationType:operation});if(saved){adminChosen.clear();refreshAdminDirectory();}else if(event.target.isConnected)event.target.disabled=false;};
 };
 bindAdminChecks();
}

function reviewPledge(next,cancel){
 modal('تنبيه!',`<div class="pledge-copy"><p>نرجو مخافة الله في التقييم.</p><p>تتم مراجعة التقييم قبل نشره.</p><p>التقييمات غير الملائمة تعرّض صاحبها للحظر أو التقييد.</p><p class="muted">أتعهد بأن تقييمي يعبّر عن تجربتي بصدق واحترام، دون إساءة أو معلومات شخصية.</p><button class="primary" type="button" id="accept-review-pledge">موافق وأتعهّد</button></div>`);
 document.querySelector('.modal').classList.add('pledge-card');
 const accept=document.querySelector('#accept-review-pledge');
 accept.onclick=async()=>{if(accept.disabled)return;accept.disabled=true;try{await next();}finally{if(accept.isConnected)accept.disabled=false;}};
 if(cancel){
  document.querySelector('.close-modal').onclick=cancel;
  document.querySelector('.modal-backdrop').onclick=()=>{};
  document.querySelector('.modal').addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();cancel();}});
 }
}
function reviewUpdatesReady(){return !configured||cloudCatalogue?.features?.reviewFlexibility===true;}
function ratingTagPicker(selected=[]){
 return `<fieldset class="rating-tag-picker"><legend>أوصاف تجربتك (اختياري)</legend><p class="muted">اختر حتى ستة أوصاف تعبّر عن تجربتك.</p><div class="rating-tag-options">${(reviewUpdatesReady()?REVIEW_TAGS:REVIEW_TAGS.slice(0,11)).map((tag)=>`<button type="button" class="rating-tag-choice" data-rating-tag="${escapeHtml(tag.label)}" data-tone="${tag.tone}" aria-pressed="${Array.isArray(selected)&&selected.includes(tag.label)}"><i aria-hidden="true"></i><span>${tag.label}</span></button>`).join('')}</div><small class="tag-count" aria-live="polite"></small></fieldset>`;
}
function chosenRatingTags(form){return [...form.querySelectorAll('[data-rating-tag][aria-pressed=true]')].map((button)=>button.dataset.ratingTag);}
function bindRatingTags(form){
 const update=()=>{const count=chosenRatingTags(form).length;form.querySelector('.tag-count').textContent=`${count} / 6 أوصاف`;};
 form.querySelectorAll('[data-rating-tag]').forEach((button)=>button.onclick=()=>{
  const selected=button.getAttribute('aria-pressed')==='true';
  if(!selected&&chosenRatingTags(form).length>=6){toast('اختر ستة أوصاف كحد أقصى.');return;}
  if(!selected&&['محاضرة ممتعة','محاضرة مملة'].includes(button.dataset.ratingTag))form.querySelectorAll('[data-rating-tag]').forEach((other)=>{if(other!==button&&['محاضرة ممتعة','محاضرة مملة'].includes(other.dataset.ratingTag))other.setAttribute('aria-pressed','false');});
  button.setAttribute('aria-pressed',String(!selected));update();
 });update();
}
function reviewSubmitted(){
 modal('تم إرسال طلبك',`<p>وصل تقييمك إلى الإدارة، وسيظهر بعد المراجعة والاعتماد.</p><div class="detail-actions"><button type="button" class="primary" id="review-success-home">الصفحة الرئيسية</button><button type="button" class="secondary" id="review-success-another">تقييم دكتور آخر</button></div>`);
 document.querySelector('#review-success-home').onclick=()=>{document.body.classList.remove('modal-open');setPage('home');render();window.scrollTo({top:0});};
 // Keep the source page, selected college/course, carousel position and scroll.
 document.querySelector('#review-success-another').onclick=closeModal;
}
function publicReviewGrade(row){
 return Number.isInteger(row.grade)&&row.grade>=0&&row.grade<=100?`<p class="published-grade">الدرجة في المادة: <b>${row.grade} / 100</b> · دون اسم</p>`:'';
}
function reviewTagLabels(tags){
 return Array.isArray(tags)&&tags.length?`<div class="published-tags">${REVIEW_TAGS.filter((tag)=>tags.includes(tag.label)).map((tag)=>`<span data-tone="${tag.tone}"><i aria-hidden="true"></i>${tag.label}</span>`).join('')}</div>`:'';
}
function onlineCountText(){return presenceCount===null?(presenceBusy?'جارٍ حساب المتصلين…':'عدد المتصلين غير متاح حاليًا'):`عدد المتصلين حاليًا ${presenceCount.toLocaleString('en-US')}`;}
async function refreshPresence(visible=!document.hidden){
 if(!configured||cloudBooting||presenceBusy||(!visible&&!guestProfile))return;
 presenceBusy=true;
 try{
  if(!guestProfile)guestProfile=await ensureGuestSession();
  const result=await api('guest.presence',{tabId:presenceTabId,visible});
  presenceCount=Number.isSafeInteger(result.online)&&result.online>=0?result.online:null;
 }catch{presenceCount=null;}
 finally{presenceBusy=false;document.querySelectorAll('[data-online-count]').forEach((element)=>element.textContent=onlineCountText());}
}

window.addEventListener('miyar-auth', async ({ detail }) => {
  const previous = googleSession?.user.id || null;
  const owner = detail.session?.user.id || null;
  googleSession = detail.session;
  // Supabase also emits SIGNED_IN when a tab becomes visible. A new token for
  // the same account must not replace the DOM, reset scrolling or lose drafts.
  if (previous === owner) return;
  const generation = ++authGeneration;
  miyarAssistant.reset();
  cloudMe = null;
  cloudQueue = null;
  studentProfile = null;
  storage.removeItem('miyar-profile');
  scopeCatalogue();
  if (owner) {
    signedOut = false;
    storage.setItem('miyar-session', 'active');
  } else if (detail.event === 'SIGNED_OUT') storage.setItem('miyar-session', signedOut ? 'signed-out' : 'guest');
  // Startup owns the first complete render; local logout owns its confirmation.
  if (cloudBooting || localSignOut) return;
  document.body.classList.remove('modal-open');
  if (owner) { renderStartup(); await connectCloudAccount(false); }
  try { await selectNajranAutomatically(); }
  catch (error) {
    if (generation === authGeneration) { cloudStatus = 'error'; cloudError = error.message; }
  }
  if (generation !== authGeneration) return;
  render();
  refreshSavedUpdates();
  accountDeletionIntent();
});
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href^="#"]');
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!link)return;
 const next=link.getAttribute('href').slice(1)||'home';
 if(!pageNames.includes(next))return;
 event.preventDefault();
 if(next===page&&!document.querySelector('.modal-backdrop'))return;
 document.body.classList.remove('modal-open');setPage(next);render();window.scrollTo({top:0});
});
window.addEventListener("popstate", () => {
  const wasShared = sharedTimetablePayload !== null;
  sharedTimetablePayload = readSharedTimetable();
  document.body.classList.remove("modal-open");
  page = pageNames.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
  render();
  if (wasShared && sharedTimetablePayload === null && configured && cloudBooting) void loadCloud();
  window.scrollTo({top:navigation.savedScroll(),behavior:'instant'});
});
window.addEventListener("focus", () => { if (!document.hidden) {refreshSavedUpdates();refreshPresence();} });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshSavedUpdates();refreshPresence(); });
window.addEventListener("pagehide",()=>refreshPresence(false));
setInterval(()=>{if(!document.hidden)refreshPresence();},30000);
setInterval(() => { if (!document.hidden) refreshSavedUpdates(); }, 60000);
window.addEventListener("resize", () => {arrangeTimetableNavigation();updateCarouselControls();});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});
window.addEventListener('miyar-auth-error',event=>{authNotice=event.detail.message;toast(authNotice);});
void setupNative({back:()=>{if(document.querySelector('.modal-backdrop')){closeModal();return true;}if(page!=='home'){previousPage();return true;}return false;},onDoctor:id=>{const url=new URL(location.href);url.searchParams.set('doctor',id);history.replaceState(history.state,'',url);if(!cloudBooting&&doctors.some(d=>d.id===id))detail(id);},onError:toast}).catch(()=>toast('تعذّر تهيئة إحدى وظائف الجهاز. أعد فتح التطبيق.'));
setupPwa();
setupInteractions();
setupCursor();
if(new URLSearchParams(location.search).get('action')==='delete-account')storage.setItem('miyar-delete-account-intent','true');
if (useEntryGate&&sharedTimetablePayload===null) showUniversityEntrance({loading:true});
render();
if (configured&&sharedTimetablePayload===null) loadCloud();
const sharedId = +new URLSearchParams(location.search).get("doctor");
if (doctors.some((d) => d.id === sharedId)) detail(sharedId);
