'use strict';
'require baseclass';
'require rpc';

var callPonStatus = rpc.declare({
	object: 'luci.zte-pon',
	method: 'status_json',
	expect: { '': {} }
});

var callNetDevStatus = rpc.declare({
	object: 'network.device',
	method: 'status',
	expect: { '': {} }
});

var cardEl = null;
var retryTimer = null;

function flag(v) {
	return v === true || v === 1 || v === '1' || v === 'true';
}

function num(v) {
	var n = Number(v);
	return isFinite(n) ? n : null;
}

function fmtPortBytes(v) {
	var n = num(v);
	return n == null || n < 0 ? '--' : String.format('%1024.1mB', n);
}

function fmtDbm(v) {
	var n = num(v);
	return n == null ? '--' : n.toFixed(2) + ' dBm';
}

function fmtTemp(v) {
	var n = num(v);
	return n == null ? '--' : n.toFixed(2) + ' °C';
}

function ponTitle(mode) {
	var m = String(mode || '').toLowerCase();
	if (m === 'xgpon' || m === 'xg-pon')
		return 'XG-PON';
	if (m === 'gpon')
		return 'GPON';
	if (m === 'xgspon')
		return 'XGS-PON';
	if (m === 'epon')
		return '1G-EPON';
	if (m === '10gepon' || m === '10gepon_asym' || m === '10gepon_sym' || m.indexOf('10gepon-') === 0 || m === '10g-epon')
		return '10G-EPON';
	return mode ? String(mode).toUpperCase() : 'PON';
}

function fetchPon() {
	return callPonStatus().then(function(res) {
		if (!res || res.code !== 0 || typeof res.stdout !== 'string')
			return null;
		try {
			return JSON.parse(res.stdout);
		} catch (e) {
			return null;
		}
	}).catch(function() {
		return null;
	});
}

function findPortGrid() {
	var imgs = document.querySelectorAll('#view .ifacebox > .ifacebox-body > img[src*="port_"]');
	for (var i = 0; i < imgs.length; i++) {
		var box = imgs[i].parentNode.parentNode;
		if (box && box.hasAttribute && box.hasAttribute('data-pon-card'))
			continue;
		if (box && box.parentNode)
			return box.parentNode;
	}
	return null;
}

function attachCard() {
	if (!cardEl)
		return false;
	var grid = findPortGrid();
	if (!grid)
		return false;
	if (grid.firstElementChild !== cardEl)
		grid.insertBefore(cardEl, grid.firstElementChild);
	return true;
}

function scheduleAttach() {
	if (retryTimer)
		return;
	var tries = 0;
	function tick() {
		if (attachCard()) {
			retryTimer = null;
			return;
		}
		tries++;
		if (tries < 80)
			retryTimer = setTimeout(tick, 100);
		else
			retryTimer = null;
	}
	retryTimer = setTimeout(tick, 0);
}

function buildChildren(data) {
	var p = data && data.pon ? data.pon : null;
	var net = data && data.net ? data.net : null;
	var driver = p && p.driver ? p.driver : {};
	var optical = p && p.optical ? p.optical : {};
	var stats = net && net.statistics ? net.statistics : {};
	var linkUp = !!(net && net.carrier);
	var onuNum = num(driver.onu_state_num);
	var registered = onuNum === 5 && flag(driver.service_ready);
	var stateShort = driver.onu_state ? String(driver.onu_state).replace(/\s*\(.*?\)\s*$/, '') : (onuNum != null ? 'O' + onuNum : '');
	var modeTitle = ponTitle(driver.mode);
	var stateLine = modeTitle + ' (' + (stateShort || (registered ? 'O5' : '--')) + ')';
	var onuId = num(driver.onu_id_num);
	var tip = E('span', { 'class': 'cbi-tooltip' }, [
		E('div', {}, 'ONU 状态: ' + (driver.onu_state || '-')),
		E('div', {}, 'ONU-ID: ' + ((onuId != null && onuId > 0 && onuId < 1023) ? onuId : '-')),
		E('div', {}, 'RX 光功率: ' + fmtDbm(optical.rx_power_dbm)),
		E('div', {}, 'TX 光功率: ' + fmtDbm(optical.tx_power_dbm)),
		E('div', {}, '温度: ' + fmtTemp(optical.temp_c))
	]);
	var statsContent = [
		'\u25b2\u202f' + fmtPortBytes(stats.tx_bytes),
		E('br'),
		'\u25bc\u202f' + fmtPortBytes(stats.rx_bytes)
	];
	statsContent.push(tip);

	return [
		E('div', { 'class': 'ifacebox-head', 'style': 'font-weight:bold' }, ['PON']),
		E('div', { 'class': 'ifacebox-body' }, [
			E('img', {
				'src': L.resource('icons/port_%s.svg').format(linkUp ? 'up' : 'down'),
				'alt': ''
			}),
			E('br'),
			E('span', {}, stateLine)
		]),
		E('div', { 'class': 'ifacebox-head cbi-tooltip-container', 'style': 'display:flex' }, [
			E('div', {
				'class': 'zonebadge',
				'style': 'cursor:help;flex:1;height:3px;opacity:' + (linkUp ? 1 : 0.25) + ';background:' + (linkUp ? '#2ebc4f' : '#999')
			})
		]),
		E('div', { 'class': 'ifacebox-body' }, [
			E('div', { 'class': 'cbi-tooltip-container', 'style': 'text-align:left;font-size:80%' }, statsContent)
		])
	];
}

function updateCard(data) {
	if (!cardEl) {
		cardEl = E('div', {
			'class': 'ifacebox',
			'data-pon-card': '1',
			'style': 'margin:.25em;width:100px;cursor:pointer'
		});
		cardEl.addEventListener('click', function() {
			window.location.href = L.url('admin/network/zte-pon/status');
		});
	}
	var children = buildChildren(data);
	while (cardEl.firstChild)
		cardEl.removeChild(cardEl.firstChild);
	children.forEach(function(child) {
		cardEl.appendChild(child);
	});
	if (!attachCard())
		scheduleAttach();
}

return baseclass.extend({
	title: 'PON 状态',

	load: function() {
		return Promise.all([
			fetchPon(),
			L.resolveDefault(callNetDevStatus(), {})
		]).then(function(res) {
			return {
				pon: res[0],
				net: res[1] && res[1].pon ? res[1].pon : null
			};
		});
	},

	render: function(data) {
		updateCard(data);
		return null;
	}
});
