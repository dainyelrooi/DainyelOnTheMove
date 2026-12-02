import {confirmOwnerAction} from '../assets/owner-confirm.js';
import {initContactInbox,clearContactInbox} from '../assets/contact-inbox.js';
import {initAdminOverview,clearAdminOverview} from '../assets/admin-overview.js';
import {initWebsiteDesk,clearWebsiteDesk} from '../assets/website-desk.js';
import { initOwnerAuth } from '../assets/admin-auth.js';
import {initCloudflareInbox,clearCloudflareInbox} from '../assets/cloudflare-admin.js';
import {space, sharedDataReadOnly} from '../assets/site-environment.js';
import {watchOwnerPage} from '../assets/owner-review-pages.js';
import {countries,countryFor,nextSharedLocation,nextSharedVisit,publicVisits,mergeDestinations,removeSharedVisit,removeSharedStop,sharedStops} from '../assets/visited-model.js?v=visits2';
import {getDestinationArchive} from '../assets/visited-data.js?v=visits1';
import {
  collection,
  collectionGroup,
  deleteDoc as firestoreDeleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc as firestoreSetDoc,
  startAfter,
  updateDoc as firestoreUpdateDoc,
  where
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import { db } from './firebase.js';

// These older collections are shared with live. Test/preview pages may inspect
// them, but only the official live workspace may invoke their write operations.
const liveWrite = operation => (...args) => sharedDataReadOnly
  ? Promise.reject(new Error('Shared live data is read-only on this test website.')) : operation(...args);
const deleteDoc = liveWrite(firestoreDeleteDoc), setDoc = liveWrite(firestoreSetDoc), updateDoc = liveWrite(firestoreUpdateDoc);
const pageSdk = {query, limit, startAfter, onSnapshot};
function freezeSharedControls(container) {
  if (sharedDataReadOnly) container?.querySelectorAll('button,input,select,textarea').forEach(control => { control.disabled = true; });
}
import {initContentCalendar,clearContentCalendar} from '../assets/content-calendar.js';
import {initPinterestDesk,clearPinterestDesk} from '../assets/admin-pinterest.js';
import {initPublishingDesk as initJourneyStudio,clearPublishingDesk as clearJourneyStudio} from '../assets/publishing-desk.js';
import {initPostcardDesk,clearPostcardDesk} from '../assets/postcard-desk.js';
import {setReviewCount,failReviewCount,resetReviewCounts} from '../assets/admin-review-badges.js';

const pendingList = document.getElementById('pending-list');
const pendingStatus = document.getElementById('pending-status');
const publishedList = document.getElementById('published-list');
const publishedStatus = document.getElementById('published-status');
const fieldNotesList = document.getElementById('field-notes-admin-list');
const fieldNotesStatus = document.getElementById('field-notes-admin-status');
const communityPendingList = document.getElementById('community-pending-list');
const communityPendingStatus = document.getElementById('community-pending-status');
const communityRepliesList = document.getElementById('community-replies-list');
const communityRepliesStatus = document.getElementById('community-replies-status');
const communityPublishedList = document.getElementById('community-published-list');
const communityPublishedStatus = document.getElementById('community-published-status');
const locationForm = document.getElementById('admin-location-form');
const sharedDateInput=document.getElementById('admin-location-shared-date');document.getElementById('admin-location-add-stop').addEventListener('change',event=>{sharedDateInput.required=event.target.checked;});sharedDateInput.defaultValue=sharedDateInput.value=sharedDateInput.max=new Date().toISOString().slice(0,10);
const locationCity = document.getElementById('admin-location-city');
const locationCountry = document.getElementById('admin-location-country');
const locationPlace = document.getElementById('admin-location-place');
const locationUpdated = document.getElementById('admin-location-updated');
const locationStatus = document.getElementById('admin-location-status');
const locationClearButton = document.getElementById('admin-location-clear');
const locationDeviceButton = document.getElementById('admin-location-device');
const locationDocument = doc(db, 'siteStatus', space==='production'?'current':'staging');
const locationHistory = document.getElementById('admin-location-history');
const countryChoices = document.getElementById('admin-location-countries');
for(const country of [...countries].sort((a,b)=>a.name.localeCompare(b.name))) {
  const option=document.createElement('option');option.value=country.name;option.label=country.aliases.filter(name=>name!==country.name&&name!==country.code).join(' · ');countryChoices.append(option);
}

const communityTopicNames = new Map([
  ['thailand', 'Thailand'],
  ['bali', 'Bali'],
  ['philippines', 'The Philippines'],
  ['solo-travel', 'Solo travel'],
  ['budget', 'Budget & planning'],
  ['culture', 'Culture & experiences'],
  ['video-gear', 'Video, camera & gear'],
  ['general', 'General travel']
]);

let stopPendingListener;
let stopPublishedListener;
let stopFieldNotesListener;
let stopCommunityPendingListener;
let stopCommunityPublishedListener;
let stopCommunityRepliesListener;
let stopLocationListener;
let deviceLocationAttempted = false;
let reviewSession = 0;

function setStatus(element, message, isError = false) {
  element.hidden = false;
  element.dataset.state = isError ? 'error' : 'success';
  element.textContent = message;
}

function questionMeta(data) {
  return `${data.topic.replaceAll('-', ' ')}${data.displayName ? ` · ${data.displayName}` : ''}`;
}

function createQuestionHeader(questionDocument) {
  const data = questionDocument.data();
  const meta = document.createElement('p');
  meta.className = 'question-meta';
  meta.textContent = questionMeta(data);
  const question = document.createElement('p');
  question.className = 'pending-question';
  question.textContent = data.question;
  return { data, meta, question };
}

async function deleteQuestion(questionDocument, button, statusElement) {
  if (!window.confirm('Delete this question permanently? This cannot be undone.')) return;
  button.disabled = true;
  try {
    await deleteDoc(doc(db, 'questions', questionDocument.id));
    setStatus(statusElement, 'Question deleted permanently.');
  } catch {
    setStatus(statusElement, 'That question could not be deleted. Please try again.', true);
    button.disabled = false;
  }
}

function createDeleteButton(questionDocument, statusElement) {
  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'danger-button';
  deleteButton.textContent = 'Delete question';
  deleteButton.addEventListener('click', () => deleteQuestion(questionDocument, deleteButton, statusElement));
  return deleteButton;
}

function makePendingCard(questionDocument) {
  const { meta, question } = createQuestionHeader(questionDocument);
  const card = document.createElement('article');
  card.className = 'pending-card';

  const answerLabel = document.createElement('label');
  answerLabel.className = 'field-label';
  answerLabel.htmlFor = `answer-${questionDocument.id}`;
  answerLabel.textContent = 'Your answer';

  const answerInput = document.createElement('textarea');
  answerInput.id = `answer-${questionDocument.id}`;
  answerInput.className = 'answer-input';
  answerInput.maxLength = 3000;
  answerInput.required = true;
  answerInput.placeholder = 'Write the reply you want to share publicly…';

  const actions = document.createElement('div');
  actions.className = 'pending-actions';
  const publishButton = document.createElement('button');
  publishButton.type = 'button';
  publishButton.className = 'primary-button';
  publishButton.textContent = 'Publish answer';
  publishButton.addEventListener('click', async () => {
    const answer = answerInput.value.trim();
    if (answer.length < 2) {
      answerInput.setCustomValidity('Please write an answer before publishing.');
      answerInput.reportValidity();
      answerInput.addEventListener('input', () => answerInput.setCustomValidity(''), { once: true });
      return;
    }
    publishButton.disabled = true;
    try {
      await updateDoc(doc(db, 'questions', questionDocument.id), {
        status: 'published', answer, answeredAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
      setStatus(pendingStatus, 'Published. The answer is now visible on the Q&A page.');
    } catch {
      setStatus(pendingStatus, 'That answer could not be published. Check the connection and try again.', true);
      publishButton.disabled = false;
    }
  });

  const dismissButton = document.createElement('button');
  dismissButton.type = 'button';
  dismissButton.className = 'secondary-button';
  dismissButton.textContent = 'Dismiss';
  dismissButton.addEventListener('click', async () => {
    dismissButton.disabled = true;
    try {
      await updateDoc(doc(db, 'questions', questionDocument.id), {
        status: 'rejected', updatedAt: serverTimestamp()
      });
      setStatus(pendingStatus, 'Dismissed. This question will remain private.');
    } catch {
      setStatus(pendingStatus, 'That question could not be dismissed. Please try again.', true);
      dismissButton.disabled = false;
    }
  });

  actions.append(publishButton, dismissButton, createDeleteButton(questionDocument, pendingStatus));
  card.append(meta, question, answerLabel, answerInput, actions);
  return card;
}

function makePublishedCard(questionDocument) {
  const { data, meta, question } = createQuestionHeader(questionDocument);
  const card = document.createElement('article');
  card.className = 'pending-card answered-card';

  const answerLabel = document.createElement('label');
  answerLabel.className = 'field-label';
  answerLabel.htmlFor = `published-answer-${questionDocument.id}`;
  answerLabel.textContent = 'Public answer';

  const answerInput = document.createElement('textarea');
  answerInput.id = `published-answer-${questionDocument.id}`;
  answerInput.className = 'answer-input';
  answerInput.maxLength = 3000;
  answerInput.value = data.answer || '';

  const actions = document.createElement('div');
  actions.className = 'pending-actions';
  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'primary-button';
  saveButton.textContent = 'Save answer changes';
  saveButton.addEventListener('click', async () => {
    const answer = answerInput.value.trim();
    if (answer.length < 2) {
      answerInput.setCustomValidity('An answer needs at least two characters.');
      answerInput.reportValidity();
      answerInput.addEventListener('input', () => answerInput.setCustomValidity(''), { once: true });
      return;
    }
    saveButton.disabled = true;
    try {
      await updateDoc(doc(db, 'questions', questionDocument.id), {
        answer, answeredAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
      setStatus(publishedStatus, 'Answer updated on the public Q&A page.');
    } catch {
      setStatus(publishedStatus, 'That answer could not be updated. Please try again.', true);
      saveButton.disabled = false;
    }
  });

  actions.append(saveButton, createDeleteButton(questionDocument, publishedStatus));
  card.append(meta, question, answerLabel, answerInput, actions);
  return card;
}

function makeFieldNotesCard(subscriberDocument) {
  const data = subscriberDocument.data();
  const card = document.createElement('article');
  card.className = 'pending-card answered-card';
  const meta = document.createElement('p');
  meta.className = 'question-meta';
  meta.textContent = 'Field Notes · interest saved · email not verified';
  const email = document.createElement('p');
  email.className = 'pending-question';
  email.textContent = data.email;
  const actions = document.createElement('div');
  actions.className = 'pending-actions';
  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'danger-button';
  removeButton.textContent = 'Remove subscription';
  removeButton.addEventListener('click', async () => {
    if (!window.confirm(`Remove ${data.email} from Field Notes?`)) return;
    removeButton.disabled = true;
    try {
      await deleteDoc(doc(db, 'fieldNotes', subscriberDocument.id));
      setStatus(fieldNotesStatus, 'Subscription removed.');
    } catch {
      setStatus(fieldNotesStatus, 'That subscription could not be removed. Please try again.', true);
      removeButton.disabled = false;
    }
  });
  actions.append(removeButton);
  card.append(meta, email, actions);
  return card;
}

function communityMeta(data) {
  const topic = communityTopicNames.get(data.topic) || 'Travel conversation';
  return `Community · ${topic} · ${data.displayName}`;
}

function createCommunityHeader(threadDocument) {
  const data = threadDocument.data();
  const meta = document.createElement('p');
  meta.className = 'question-meta';
  meta.textContent = communityMeta(data);
  const question = document.createElement('p');
  question.className = 'pending-question';
  question.textContent = data.question;
  return { data, meta, question };
}

function makeCommunityPendingCard(threadDocument) {
  const { meta, question } = createCommunityHeader(threadDocument);
  const card = document.createElement('article');
  card.className = 'pending-card';

  const actions = document.createElement('div');
  actions.className = 'pending-actions';

  const publishButton = document.createElement('button');
  publishButton.type = 'button';
  publishButton.className = 'primary-button';
  publishButton.textContent = 'Publish discussion';
  publishButton.addEventListener('click', async () => {
    publishButton.disabled = true;
    try {
      await updateDoc(threadDocument.ref, {
        status: 'published',
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setStatus(communityPendingStatus, 'Community discussion published. Visitors can now send replies for review.');
    } catch {
      setStatus(communityPendingStatus, 'That community discussion could not be published. Please try again.', true);
      publishButton.disabled = false;
    }
  });

  const dismissButton = document.createElement('button');
  dismissButton.type = 'button';
  dismissButton.className = 'secondary-button';
  dismissButton.textContent = 'Dismiss';
  dismissButton.addEventListener('click', async () => {
    dismissButton.disabled = true;
    try {
      await updateDoc(threadDocument.ref, {
        status: 'rejected',
        updatedAt: serverTimestamp()
      });
      setStatus(communityPendingStatus, 'Dismissed. This community question will remain private.');
    } catch {
      setStatus(communityPendingStatus, 'That community question could not be dismissed. Please try again.', true);
      dismissButton.disabled = false;
    }
  });

  actions.append(publishButton, dismissButton);
  card.append(meta, question, actions);
  return card;
}

function makeCommunityPublishedCard(threadDocument) {
  const { meta, question } = createCommunityHeader(threadDocument);
  const card = document.createElement('article');
  card.className = 'pending-card answered-card';
  const actions = document.createElement('div');
  actions.className = 'pending-actions';

  const hideButton = document.createElement('button');
  hideButton.type = 'button';
  hideButton.className = 'danger-button';
  hideButton.textContent = 'Hide discussion';
  hideButton.addEventListener('click', async () => {
    if (!window.confirm('Hide this discussion and all of its public replies from visitors?')) return;
    hideButton.disabled = true;
    try {
      await updateDoc(threadDocument.ref, {
        status: 'rejected',
        updatedAt: serverTimestamp()
      });
      setStatus(communityPublishedStatus, 'Community discussion hidden from visitors.');
    } catch {
      setStatus(communityPublishedStatus, 'That community discussion could not be hidden. Please try again.', true);
      hideButton.disabled = false;
    }
  });

  actions.append(hideButton);
  card.append(meta, question, actions);
  return card;
}

async function makeCommunityReplyCard(replyDocument, parentReads = new Map()) {
  const data = replyDocument.data();
  const card = document.createElement('article');
  card.className = 'pending-card';

  const threadReference = replyDocument.ref.parent.parent;
  let threadData;
  try {
    if (threadReference && !parentReads.has(threadReference.path)) parentReads.set(threadReference.path, getDoc(threadReference));
    const threadSnapshot = threadReference ? await parentReads.get(threadReference.path) : null;
    threadData = threadSnapshot?.exists() ? threadSnapshot.data() : null;
  } catch {
    threadData = null;
  }

  const meta = document.createElement('p');
  meta.className = 'question-meta';
  const topic = threadData ? (communityTopicNames.get(threadData.topic) || 'Travel conversation') : 'Community conversation';
  meta.textContent = `${topic} · ${data.displayName} · reply to a community question`;

  const context = document.createElement('p');
  context.className = 'pending-question';
  context.textContent = data.message;

  if (threadData) {
    const question = document.createElement('p');
    question.className = 'question-meta';
    question.textContent = `Question: ${threadData.question}`;
    card.append(meta, question, context);
  } else {
    card.append(meta, context);
  }

  const actions = document.createElement('div');
  actions.className = 'pending-actions';

  const publishButton = document.createElement('button');
  publishButton.type = 'button';
  publishButton.className = 'primary-button';
  publishButton.textContent = 'Publish reply';
  publishButton.addEventListener('click', async () => {
    publishButton.disabled = true;
    try {
      await updateDoc(replyDocument.ref, {
        status: 'published',
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setStatus(communityRepliesStatus, 'Community reply published.');
    } catch {
      setStatus(communityRepliesStatus, 'That community reply could not be published. Please try again.', true);
      publishButton.disabled = false;
    }
  });

  const dismissButton = document.createElement('button');
  dismissButton.type = 'button';
  dismissButton.className = 'secondary-button';
  dismissButton.textContent = 'Dismiss';
  dismissButton.addEventListener('click', async () => {
    dismissButton.disabled = true;
    try {
      await updateDoc(replyDocument.ref, {
        status: 'rejected',
        updatedAt: serverTimestamp()
      });
      setStatus(communityRepliesStatus, 'Dismissed. This reply will remain private.');
    } catch {
      setStatus(communityRepliesStatus, 'That community reply could not be dismissed. Please try again.', true);
      dismissButton.disabled = false;
    }
  });

  actions.append(publishButton, dismissButton);
  card.append(actions);
  return card;
}

function formatLocationUpdated(timestamp) {
  if (!timestamp?.toDate) return 'Updated just now';
  return `Updated ${timestamp.toDate().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`;
}

function renderAdminLocation(data) {
  if (!data || !data.country) {
    locationPlace.textContent = 'No current location is shared.';
    locationUpdated.textContent = 'Save a country to share it. Clearing the current location keeps previously visited destinations.';
    locationClearButton.hidden = true;
    return;
  }
  locationPlace.textContent = [data.city,data.country].filter(Boolean).join(', ');
  locationUpdated.textContent = formatLocationUpdated(data.updatedAt);
  locationClearButton.hidden = false;
}

function subscribeToLocation() {
  stopLocationListener?.();
  stopLocationListener = onSnapshot(locationDocument, snapshot => {
    const data=snapshot.exists()?snapshot.data():null;renderAdminLocation(data);
    const records=document.getElementById('admin-location-records');records.replaceChildren();
    for(const [code,years] of Object.entries(data?.visits||{})){
      const country=countries.find(c=>c.code===code),row=document.createElement('p'),button=document.createElement('button');
      row.append(document.createTextNode((country?.name||code)+' · '+years.join(', ')+' '));button.type='button';button.className='secondary-button';button.textContent='Remove automatic visit';
      button.addEventListener('click',async()=>{if(!await confirmOwnerAction('Remove this automatic visit for '+(country?.name||code)+'? Original archive entries and separate trip updates remain. If this is your current location, it will be hidden.'))return;button.disabled=true;try{await runTransaction(db,async tx=>{const row=await tx.get(locationDocument);tx.set(locationDocument,removeSharedVisit(row.data(),code,serverTimestamp()));});setStatus(locationStatus,'Automatic visit corrected.');}catch{setStatus(locationStatus,'Correction was not confirmed. Refresh before trying again.',true);button.disabled=false;}});row.append(button);records.append(row);
    }
    for(const stop of sharedStops(data)){const row=document.createElement('p'),button=document.createElement('button');row.textContent='Shared trip update: '+stop.country+' · '+stop.date+' ';button.type='button';button.className='secondary-button';button.textContent='Remove trip update';button.addEventListener('click',async()=>{if(!await confirmOwnerAction('Remove only this shared trip update? The visited archive is kept.'))return;button.disabled=true;try{await runTransaction(db,async tx=>{const row=await tx.get(locationDocument);tx.set(locationDocument,removeSharedStop(row.data(),stop.id.replace(/^shared-/,''),serverTimestamp()));});setStatus(locationStatus,'Trip update removed. Your visited destinations were kept.');}catch{setStatus(locationStatus,'Trip update removal was not confirmed.',true);button.disabled=false;}});row.append(button);records.append(row);}
    getDestinationArchive().then(base=>{
      const visits=data?.version===2?publicVisits(data).visits:{};
      locationHistory.textContent=mergeDestinations(base,visits).length+' visited destinations. Repeat check-ins do not add a second destination; visit years are kept.';
    }).catch(()=>{locationHistory.textContent='Saved visited destinations will be shown after the archive loads.';});
  }, () => {
    locationPlace.textContent = 'Current location could not load.';
    locationUpdated.textContent = 'Refresh and try again.';
  });
}

async function saveLocation(city, country, successMessage) {
  try {
    await runTransaction(db,async transaction=>{
      const snapshot=await transaction.get(locationDocument);
      transaction.set(locationDocument,nextSharedLocation(snapshot.exists()?snapshot.data():null,{city,country,...(document.getElementById('admin-location-add-stop').checked?{sharedDate:document.getElementById('admin-location-shared-date').value,dateValue:new Date(document.getElementById('admin-location-shared-date').value+'T00:00:00Z')}:{})},serverTimestamp()));
    });
    setStatus(locationStatus, successMessage);
    return true;
  } catch {
    setStatus(locationStatus, 'The location and visited list could not be confirmed. Your input is kept; refresh to check the saved state before trying again.', true);
    return false;
  }
}

locationForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!locationForm.reportValidity()) return;
  const city = locationCity.value.trim();
  const country = locationCountry.value.trim();
  if (!countryFor(country)) {setStatus(locationStatus,'Choose a recognised country from the suggestions. English and Dutch names are accepted.',true);return;}
  const button = locationForm.querySelector('[type="submit"]');
  button.disabled = true;
  const saved=await saveLocation(city, country, 'Location and visited destination saved together. The atlas and destination total update automatically.');
  if(saved)locationForm.reset();
  button.disabled = false;
});

function getDeviceCoordinates() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('unsupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 300000
    });
  });
}

async function checkInFromDevice({ automatic = false } = {}) {
  if (space === 'unsupported' || locationDeviceButton.disabled) return;
  if (!navigator.geolocation) {
    setStatus(locationStatus, 'This browser cannot provide a device location. Enter the city and country manually.', true);
    return;
  }
  const session = reviewSession;
  const isCurrent = () => session === reviewSession;
  const originalCity = locationCity.value;
  const originalCountry = locationCountry.value;
  locationDeviceButton.disabled = true;
  setStatus(locationStatus, 'Checking your device location…');
  try {
    const position = await getDeviceCoordinates();
    if (!isCurrent()) return;
    // Rounded coordinates only for the lookup. Save only the country and its
    // visit year in the atlas. The current place is shared separately.
    const latitude = Number(position.coords.latitude.toFixed(2));
    const longitude = Number(position.coords.longitude.toFixed(2));
    const lookup = new URL('https://nominatim.openstreetmap.org/reverse');
    lookup.search = new URLSearchParams({
      lat: String(latitude), lon: String(longitude), format: 'jsonv2',
      zoom: '10', addressdetails: '1', 'accept-language': 'en'
    }).toString();
    const response = await fetch(lookup, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('lookup-failed');
    const address = (await response.json()).address || {};
    if (!isCurrent()) return;
    const code = typeof address.country_code === 'string' ? address.country_code.toUpperCase() : '';
    const country = countries.find(entry => entry.code === code) || (typeof address.country === 'string' && address.country.trim() ? countryFor(address.country) : null);
    if (!country) throw new Error('place-not-found');
    const city = address.city || address.town || address.village || address.municipality || address.county || address.state_district;
    const mayFill = (input, original) => input.value === original && (!automatic || !original);
    if (mayFill(locationCity, originalCity) && typeof city === 'string' && city.length <= locationCity.maxLength) locationCity.value = city;
    if (mayFill(locationCountry, originalCountry)) locationCountry.value = country.name;

    await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(locationDocument);
      if (!isCurrent()) return;
      const visit = nextSharedVisit(snapshot.exists() ? snapshot.data() : null, country.code, serverTimestamp());
      if (visit) transaction.set(locationDocument, visit);
    }).catch(error => { throw new Error('visit-not-saved', { cause: error }); });
    if (isCurrent()) setStatus(locationStatus, `${country.name} is in your visited atlas. Share your current location separately if you want it to appear on the site.`);
  } catch (error) {
    if (!isCurrent()) return;
    if (error?.code === 1) {
      setStatus(locationStatus, 'Location permission was not granted. You can still enter a city and country manually.', true);
    } else if (error?.message === 'visit-not-saved') {
      setStatus(locationStatus, 'Your place was found, but the atlas update could not be confirmed. Your input is kept.', true);
    } else {
      setStatus(locationStatus, 'Your device location could not be turned into a country. Enter it manually or try again.', true);
    }
  } finally {
    if (isCurrent()) locationDeviceButton.disabled = false;
  }
}

locationDeviceButton.addEventListener('click', () => checkInFromDevice());

locationClearButton.addEventListener('click', async () => {
  if (!await confirmOwnerAction('Clear the current public location? The visited archive and separately shared trip updates remain.')) return;
  locationClearButton.disabled = true;
  try {
    await runTransaction(db,async transaction=>{
      const snapshot=await transaction.get(locationDocument);
      transaction.set(locationDocument,nextSharedLocation(snapshot.exists()?snapshot.data():null,null,serverTimestamp()));
    });
    setStatus(locationStatus, 'Current location hidden. Your visited destinations have been kept.');
  } catch {
    setStatus(locationStatus, 'The location could not be cleared. Please try again.', true);
  } finally {
    locationClearButton.disabled = false;
  }
});

function subscribeToFieldNotes() {
  if (stopFieldNotesListener) stopFieldNotesListener();
  const subscribers = query(collection(db, 'fieldNotes'), orderBy('createdAt', 'desc'));
  stopFieldNotesListener = watchOwnerPage(pageSdk, subscribers, {list:fieldNotesList, label:'registrations', receive:snapshot => {
    fieldNotesList.replaceChildren();
    if (snapshot.empty) {
      setStatus(fieldNotesStatus, 'No Field Notes subscriptions yet.');
      return;
    }
    fieldNotesStatus.hidden = true;
    snapshot.forEach(subscriberDocument => fieldNotesList.append(makeFieldNotesCard(subscriberDocument)));
    freezeSharedControls(fieldNotesList);
  }, failed:() => setStatus(fieldNotesStatus, 'I could not load Field Notes subscriptions. Please refresh and try again.', true)});
}

function subscribeToCommunity(session) {
  let repliesRender = 0;
  const pendingThreads = query(
    collection(db, 'communityThreads'),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'asc')
  );
  const publishedThreads = query(
    collection(db, 'communityThreads'),
    where('status', '==', 'published'),
    orderBy('createdAt', 'desc')
  );
  const pendingReplies = query(
    collectionGroup(db, 'replies'),
    where('status', '==', 'pending')
  );

  stopCommunityPendingListener = watchOwnerPage(pageSdk, pendingThreads, {list:communityPendingList, label:'community questions', receive:(snapshot, page) => {
    if (session !== reviewSession) return;
    setReviewCount('communityThreads', snapshot.size, page);
    communityPendingList.replaceChildren();
    if (snapshot.empty) {
      setStatus(communityPendingStatus, page.older ? 'No community questions on this page. Choose First to return to the current first batch.' : 'No community questions are waiting for review.');
      return;
    }
    communityPendingStatus.hidden = true;
    snapshot.forEach(threadDocument => communityPendingList.append(makeCommunityPendingCard(threadDocument)));
    freezeSharedControls(communityPendingList);
  }, failed:() => {
    if (session !== reviewSession) return;
    failReviewCount('communityThreads');
    setStatus(communityPendingStatus, 'I could not load community questions. Please refresh and try again.', true);
  }});

  stopCommunityPublishedListener = watchOwnerPage(pageSdk, publishedThreads, {list:communityPublishedList, label:'community conversations', receive:snapshot => {
    communityPublishedList.replaceChildren();
    if (snapshot.empty) {
      setStatus(communityPublishedStatus, 'No community discussions are published yet.');
      return;
    }
    communityPublishedStatus.hidden = true;
    snapshot.forEach(threadDocument => communityPublishedList.append(makeCommunityPublishedCard(threadDocument)));
    freezeSharedControls(communityPublishedList);
  }, failed:() => setStatus(communityPublishedStatus, 'I could not load public community discussions. Please refresh and try again.', true)});

  stopCommunityRepliesListener = watchOwnerPage(pageSdk, pendingReplies, {list:communityRepliesList, label:'replies', receive:async(snapshot, page) => {
    if (session !== reviewSession) return;
    const rendering = ++repliesRender;
    setReviewCount('replies', snapshot.size, page);
    communityRepliesList.replaceChildren();
    if (snapshot.empty) {
      setStatus(communityRepliesStatus, page.older ? 'No replies on this page. Choose First to return to the current first batch.' : 'No community replies are waiting for review.');
      return;
    }
    communityRepliesStatus.hidden = true;
    const documents = [...snapshot.docs].sort((left, right) => {
      const leftTime = left.data().createdAt?.toMillis?.() || 0;
      const rightTime = right.data().createdAt?.toMillis?.() || 0;
      return leftTime - rightTime;
    });
    const parentReads = new Map(), cards = await Promise.all(documents.map(row => makeCommunityReplyCard(row, parentReads)));
    if (session !== reviewSession || rendering !== repliesRender || !page.isCurrent()) return;
    communityRepliesList.replaceChildren(...cards);
    freezeSharedControls(communityRepliesList);
  }, failed:() => {
    if (session !== reviewSession) return;
    repliesRender++;
    failReviewCount('replies');
    setStatus(communityRepliesStatus, 'I could not load community replies. Please refresh and try again.', true);
  }});
}

function clearListeners() {
  reviewSession++;
  resetReviewCounts();
  [
    stopPendingListener,
    stopPublishedListener,
    stopFieldNotesListener,
    stopCommunityPendingListener,
    stopCommunityPublishedListener,
    stopCommunityRepliesListener,
    stopLocationListener
  ].forEach(listener => listener?.());
  stopPendingListener = undefined;
  stopPublishedListener = undefined;
  stopFieldNotesListener = undefined;
  stopCommunityPendingListener = undefined;
  stopCommunityPublishedListener = undefined;
  stopCommunityRepliesListener = undefined;
  stopLocationListener = undefined;
}

function subscribeToQuestions() {
  clearListeners();
  const session = reviewSession;

  const pendingQuestions = query(collection(db, 'questions'), where('status', '==', 'pending'), orderBy('createdAt', 'asc'));
  const publishedQuestions = query(collection(db, 'questions'), where('status', '==', 'published'), orderBy('createdAt', 'desc'));

  stopPendingListener = watchOwnerPage(pageSdk, pendingQuestions, {list:pendingList, label:'questions', receive:(snapshot, page) => {
    if (session !== reviewSession) return;
    setReviewCount('questions', snapshot.size, page);
    pendingList.replaceChildren();
    if (snapshot.empty) {
      setStatus(pendingStatus, page.older ? 'No questions on this page. Choose First to return to the current first batch.' : 'You’re all caught up. New questions will appear here for review.');
      return;
    }
    pendingStatus.hidden = true;
    snapshot.forEach(questionDocument => pendingList.append(makePendingCard(questionDocument)));
    freezeSharedControls(pendingList);
  }, failed:() => {
    if (session !== reviewSession) return;
    failReviewCount('questions');
    setStatus(pendingStatus, 'I could not load the review queue. Check that the owner account is verified and try again.', true);
  }});

  stopPublishedListener = watchOwnerPage(pageSdk, publishedQuestions, {list:publishedList, label:'answers', receive:snapshot => {
    publishedList.replaceChildren();
    if (snapshot.empty) {
      setStatus(publishedStatus, 'No answers are published yet.');
      return;
    }
    publishedStatus.hidden = true;
    snapshot.forEach(questionDocument => publishedList.append(makePublishedCard(questionDocument)));
    freezeSharedControls(publishedList);
  }, failed:() => setStatus(publishedStatus, 'I could not load the published answers. Please refresh and try again.', true)});

  subscribeToLocation();
  subscribeToFieldNotes();
  subscribeToCommunity(session);
}

initOwnerAuth({
  onUnlock(user) {
    const notice = document.querySelector('[data-admin-environment]');
    if (notice) {
      notice.hidden = false;
      notice.textContent = space === 'production' ? 'LIVE WEBSITE — publishing here changes what visitors see.' :
        space === 'staging' ? 'TEST WEBSITE — stories, page edits, contacts and calendar stay separate. The independent questions inbox, when connected, is also isolated and editable here. Earlier questions are shared with live and are read-only here. Location and visited destinations use separate test storage.' :
        'This hostname is not configured. Open the official live or test admin; storage changes are disabled here.';
    }
    if (space === 'unsupported') {
      document.querySelectorAll('#dashboard button:not(#sign-out),#dashboard input,#dashboard select,#dashboard textarea').forEach(control => { control.disabled = true; });
      return;
    }
    subscribeToQuestions();
    if (!deviceLocationAttempted) {
      deviceLocationAttempted = true;
      void checkInFromDevice({ automatic: true });
    }
    initCloudflareInbox(user).catch(()=>{});
    initContactInbox();
    initAdminOverview();
    initWebsiteDesk().catch(()=>{});
    initJourneyStudio(user).catch(()=>{});
    initPostcardDesk(user).catch(()=>{});
    initContentCalendar(db);
    initPinterestDesk();
  },
  onLock() {
    deviceLocationAttempted = false;
    locationDeviceButton.disabled = false;
    locationForm.reset();
    locationStatus.hidden = true;
    clearCloudflareInbox();
    clearContactInbox();
    clearAdminOverview();
    clearWebsiteDesk();
    clearContentCalendar();
    clearPinterestDesk();
    clearJourneyStudio();
    clearPostcardDesk();
    clearListeners();
    for (const list of [pendingList, publishedList, fieldNotesList, communityPendingList,
      communityRepliesList, communityPublishedList]) list.replaceChildren();
  }
});
