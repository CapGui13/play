'use strict';

const refresh = document.getElementById('refresh');
const statusLine = document.getElementById('status');
const roomList = document.getElementById('rooms');
const table = new URLSearchParams(location.search).get('table');
const api = new URL('https://api-gen-beta.vercel.app/api/play-rooms');

if (table !== null) {
    document.getElementById('page-title').textContent = 'Table en spectateur';
    document.getElementById('back').hidden = false;
    api.searchParams.set('table', table);
}

function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
}

function roomCard({ code, detail, id }) {
    const card = document.createElement('article');
    const direct = typeof code === 'string' && /^\d{4}$/.test(code);
    const title = direct ? 'Salle ' + code : 'Table en spectateur';
    const join = element('a', direct ? 'Entrer dans la salle' : 'Suivre la table');
    join.href = direct ? '../?room=' + code : './?table=' + encodeURIComponent(id);
    join.target = '_blank';
    join.rel = 'noopener noreferrer';
    if (direct) join.setAttribute('aria-label', 'Entrer dans la salle ' + code);
    card.append(element('h2', title), element('p', detail), join);
    return card;
}

const seats = { N: 'Nord', E: 'Est', S: 'Sud', W: 'Ouest' };
const suits = { S: '♠', H: '♥', D: '♦', C: '♣' };

function auctionTable(board) {
    const order = ['W', 'N', 'E', 'S'];
    const auction = document.createElement('table');
    auction.className = 'auction';
    auction.append(element('caption', 'Enchères'));
    const header = auction.createTHead().insertRow();
    for (const seat of order) header.append(element('th', seats[seat]));
    const body = auction.createTBody();
    let row;
    let column = 4;
    for (const { seat, call } of board.calls) {
        const pos = order.indexOf(seat);
        if (pos < 0) continue;
        if (pos < column) {
            row = body.insertRow();
            for (let i = 0; i < 4; i++) row.insertCell();
        }
        const label = call === 'PASS' ? 'Passe' : call.replace(/NT|[CDHS]$/, s => suits[s] || 'SA');
        row.cells[pos].textContent = label;
        column = pos + 1;
    }
    return auction;
}

function boardCard(room) {
    if (room.code) return roomCard(room);
    const card = document.createElement('article');
    card.append(element('h2', room.detail));
    if (!room.board) {
        card.append(element('p', 'En attente de la première donne.'));
        return card;
    }
    const board = room.board;
    const vuln = { None: 'Personne', Both: 'Tous', NS: 'Nord-Sud', EW: 'Est-Ouest' };
    card.append(element('p', 'Donneur : ' + (seats[board.dealer] || '—') + ' · Vulnérabilité : ' + (vuln[board.vulnerable] || '—')));
    const hands = document.createElement('div');
    hands.className = 'hands';
    for (const hand of board.hands) {
        const section = document.createElement('section');
        section.append(element('h3', [hand.label, hand.name].filter(Boolean).join(' · ')));
        hand.suits.forEach((ranks, i) => {
            const holding = ranks.replace(/[KQJT]/g, r => ({ K: 'R', Q: 'D', J: 'V', T: '10' })[r]);
            const line = element('div', Object.values(suits)[i] + ' ' + (holding || '—'));
            if (i === 1 || i === 2) line.className = 'red';
            section.append(line);
        });
        hands.append(section);
    }
    card.append(hands, board.calls.length ? auctionTable(board) : element('p', 'Les enchères n’ont pas encore commencé.'));
    return card;
}

async function loadRooms() {
    if (refresh.disabled) return;
    refresh.disabled = true;
    try {
        const response = await playNetworkFetch('admin.rooms', api, { cache: 'no-store', credentials: 'omit' });
        if (table !== null && response.status === 404) {
            roomList.replaceChildren();
            statusLine.textContent = 'Cette salle n’est plus connectée.';
            return;
        }
        if (!response.ok) throw new Error('Rooms unavailable');
        const { rooms, observedAt } = await response.json();
        const time = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', timeStyle: 'medium' }).format(new Date(observedAt));
        const count = rooms.length === 0 ? 'Aucune salle connectée détectée.' :
            rooms.length === 1 ? '1 salle connectée.' : rooms.length + ' salles connectées.';
        roomList.replaceChildren(...rooms.map(table === null ? roomCard : boardCard));
        statusLine.textContent = (table === null ? count + ' ' : '') + 'Relevé à ' + time + ' (Paris).';
    } catch {
        roomList.replaceChildren();
        statusLine.textContent = 'Données indisponibles. Tu peux réessayer avec Actualiser.';
    } finally {
        refresh.disabled = false;
    }
}

refresh.addEventListener('click', loadRooms);
loadRooms();
if (table !== null) {
    setInterval(() => { if (!document.hidden) loadRooms(); }, 15000);
}
