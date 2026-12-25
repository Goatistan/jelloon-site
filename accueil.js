// Les bulles de l'accueil : elles tombent doucement, comme dans le jeu, s'écartent du doigt et éclatent quand on les touche. Rien n'est gardé ; le seul appel réseau est l'inscription, envoyée à Brevo.
(() => {
	const toile = document.getElementById('ciel'), g = toile.getContext('2d'), calme = matchMedia('(prefers-reduced-motion: reduce)')
	const dossier = new URL('images/accueil/', document.currentScript ? document.currentScript.src : location.href).href
	const COULEURS = ['#ff297d', '#ffbf00', '#00d973', '#00a3ff', '#854dff', '#ffffff'], hasard = (a, b) => a + Math.random() * (b - a)
	const image = n => { const i = new Image(); i.onload = () => { if (calme.matches) dessiner() }; i.src = dossier + n + '.webp'; return i }
	const nettes = COULEURS.map((_, k) => image('b' + k)), floues = COULEURS.map((_, k) => image('b' + k + 'f'))
	let L = 0, H = 0, bulles = [], gouttes = [], doigt = null, avant = 0, boucle = 0

	const chute = b => b.loin ? 10 + b.r * .14 : 18 + b.r * .28
	function naitre(k, loin, y) {
		const base = Math.min(Math.max(L, 520), 1300), r = loin ? base * hasard(.03, .075) : base * [.115, .055, .085, .045, .1, .07][k % 6] * hasard(.88, 1.12)
		// les nettes naissent sur les côtés : le milieu reste au logo et au champ
		const x = loin ? hasard(0, L) : k % 2 ? L - hasard(-.3 * r, Math.max(L * .24, r)) : hasard(-.3 * r, Math.max(L * .24, r))
		return { k, loin, r, x, y: y ?? -r * hasard(1.4, 2.8), vx: 0, vy: 0, sx: 0, vs: 0, t: hasard(0, 6.28), a: loin ? 0 : hasard(-.12, .12), vie: 1 }
	}
	function remplir() {
		const n = L < 620 ? 8 : 12
		bulles = []
		for (let i = 0; i < n + 2; i++) bulles.push(naitre(i % 6, true, hasard(0, H)))
		for (let i = 0; i < n; i++) bulles.push(naitre(i % 6, false, H * (((i * .618) % 1) * 1.15)))
		for (let i = 0; i < 90; i++) avancer(1 / 30) // elles se sont déjà écartées à la première image
	}
	function taille() {
		const l = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2)
		if (l === L && h < H && H - h < 420 && document.activeElement.tagName === 'INPUT') return // le clavier du téléphone
		const neuf = !L || Math.abs(l - L) > 80
		L = l; H = h; toile.width = L * d; toile.height = H * d; g.setTransform(d, 0, 0, d, 0, 0)
		if (neuf) remplir()
		if (calme.matches) dessiner()
	}

	function avancer(dt) {
		const freine = Math.exp(-1.6 * dt)
		for (const b of bulles) {
			b.t += dt
			if (!b.loin) {
				// le milieu les repousse doucement
				const ex = Math.min(L * .37, 430), ey = Math.min(H * .34, 270), dx = (b.x - L / 2) / (ex + b.r * .7), dy = (b.y - H / 2) / (ey + b.r * .7), d2 = dx * dx + dy * dy
				if (d2 < 1) b.vx += (dx < 0 ? -1 : 1) * (1 - d2) * 130 * dt
				if (b.x < 0) b.vx += 30 * dt; if (b.x > L) b.vx -= 30 * dt
				if (doigt) {
					const px = b.x - doigt.x, py = b.y - doigt.y, d = Math.hypot(px, py) || 1, m = b.r + 70
					if (d < m) { const f = (1 - d / m) * 900 * dt; b.vx += px / d * f; b.vy += py / d * f; b.vs += f * .012 }
				}
			}
			b.vx *= freine; b.vy *= freine
			b.x += (b.vx + Math.sin(b.t * .7) * 5) * dt; b.y += (b.vy + chute(b)) * dt
			b.vs += (-b.sx * 190 - b.vs * 7) * dt; b.sx = Math.max(-.2, Math.min(.2, b.sx + b.vs * dt))
			if (b.y > H + b.r * 1.4) Object.assign(b, naitre(b.k, b.loin))
		}
		for (let i = 0; i < bulles.length; i++) for (let j = i + 1; j < bulles.length; j++) {
			const a = bulles[i], b = bulles[j]
			if (a.loin || b.loin) continue
			const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, c = a.r + b.r - d
			if (c <= 0) continue
			const f = Math.min(c, 40) * 7 * dt, p = b.r * b.r / (a.r * a.r + b.r * b.r)
			a.vx -= dx / d * f * 2 * p; a.vy -= dy / d * f * 2 * p; b.vx += dx / d * f * 2 * (1 - p); b.vy += dy / d * f * 2 * (1 - p)
		}
		for (const p of gouttes) { p.vie -= dt / p.duree; p.vy += p.poids * dt; p.x += p.vx * dt; p.y += p.vy * dt }
		gouttes = gouttes.filter(p => p.vie > 0)
	}

	function dessiner() {
		g.clearRect(0, 0, L, H)
		for (const b of bulles) {
			const i = (b.loin ? floues : nettes)[b.k]
			if (!i.complete || !i.naturalWidth) continue
			const r = b.r * (b.loin ? 1.27 : 1.017), souffle = Math.sin(b.t * 1.7) * .012 + b.sx
			g.save(); g.globalAlpha = b.loin ? .42 : 1
			g.translate(b.x, b.y); g.rotate(b.a + Math.sin(b.t * .6) * .05); g.scale(1 + souffle, 1 - souffle)
			g.drawImage(i, -r, -r, 2 * r, 2 * r); g.restore()
		}
		for (const p of gouttes) {
			g.globalAlpha = Math.min(1, p.vie * 2)
			if (p.onde) { g.strokeStyle = p.c; g.lineWidth = p.r * .16 * p.vie; g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - p.vie * .6), 0, 6.29); g.stroke(); continue }
			g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (.4 + .6 * p.vie), 0, 6.29); g.fill()
			g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(p.x - p.r * .3, p.y - p.r * .3, p.r * .25 * p.vie, 0, 6.29); g.fill()
		}
		g.globalAlpha = 1
	}

	const teinte = k => k === 5 ? COULEURS[Math.floor(hasard(0, 5))] : COULEURS[k]
	function eclater(b) {
		gouttes.push({ onde: true, x: b.x, y: b.y, r: b.r, c: '#fff', vx: 0, vy: 0, poids: 0, vie: 1, duree: .45 })
		for (let i = 0; i < 22; i++) { const a = hasard(0, 6.28), v = hasard(.8, 4.2) * b.r; gouttes.push({ x: b.x + Math.cos(a) * b.r * .6, y: b.y + Math.sin(a) * b.r * .6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - b.r, poids: 520, r: b.r * hasard(.05, .15), c: teinte(b.k), vie: 1, duree: hasard(.6, 1.1) }) }
		for (const o of bulles) if (o !== b && !o.loin) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / (b.r + o.r + 160)); o.vx += dx / d * f * 260; o.vy += dy / d * f * 260; o.vs += f * 2.2 }
		Object.assign(b, naitre(b.k, false))
	}
	// l'inscription a marché : une volée de gouttes monte du bas
	function feter() { for (let i = 0; i < 130; i++) gouttes.push({ x: L * hasard(.05, .95), y: H + hasard(0, 80), vx: hasard(-90, 90), vy: -hasard(.7, 1.55) * Math.max(H, 600), poids: 620, r: hasard(4, 13), c: teinte(5), vie: 1, duree: hasard(1.8, 3) }) }

	function image1(t) {
		const dt = Math.min((t - avant) / 1000, 1 / 30); avant = t
		if (dt > 0) avancer(dt)
		dessiner(); boucle = requestAnimationFrame(image1)
	}
	function marche() { cancelAnimationFrame(boucle); if (calme.matches || document.hidden) return dessiner(); avant = performance.now(); boucle = requestAnimationFrame(image1) }

	addEventListener('resize', taille); document.addEventListener('visibilitychange', marche); calme.addEventListener('change', marche)
	addEventListener('pointermove', e => { if (e.pointerType === 'mouse') doigt = { x: e.clientX, y: e.clientY } })
	document.documentElement.addEventListener('pointerleave', () => { doigt = null })
	toile.addEventListener('click', e => {
		if (calme.matches) return
		for (let i = bulles.length - 1; i >= 0; i--) { const b = bulles[i]; if (!b.loin && Math.hypot(b.x - e.clientX, b.y - e.clientY) < b.r * 1.05) return eclater(b) }
	})
	for (const l of document.querySelectorAll('h1 img')) {
		l.addEventListener('pointerdown', () => { l.classList.remove('presse'); void l.offsetWidth; l.classList.add('presse') })
	}

	taille(); marche()
	// le téléphone est déjà choisi quand on le reconnaît ; sur Android, Google n'ouvre la bêta qu'à l'adresse du compte Google
	const email = document.querySelector('input[type=email]'), choix = [...document.querySelectorAll('.choix input')], invite = email.placeholder
	const formulaire = document.querySelector('form'), bouton = formulaire.querySelector('button'), petit = formulaire.querySelector('.petit'), promesse = petit.textContent
	const ajuster = () => { const c = choix.find(c => c.checked); petit.textContent = c && c.dataset.invite && email.value && !/@g(oogle)?mail\.com\s*$/i.test(email.value) ? petit.dataset.google : promesse; email.placeholder = c && c.dataset.invite || invite; email.setAttribute('aria-label', email.placeholder) }
	const appareil = /android/i.test(navigator.userAgent) ? 'Android' : /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'iPhone' : ''
	for (const c of choix) { if (c.value === appareil && !choix.some(c => c.checked)) c.checked = true; c.addEventListener('change', ajuster) }
	email.addEventListener('change', ajuster); addEventListener('pageshow', ajuster); ajuster()
	// l'inscription part d'ici : sans cela, Brevo remplace la page par sa réponse brute ({"success":true})
	const montrer = n => { formulaire.hidden = true; document.getElementById(n).hidden = false; if (!calme.matches) feter() }
	// l'anti-robot de Cloudflare (Turnstile, 25/12/2026) : chargé seulement quand on commence à s'inscrire, et visible seulement s'il a un doute
	const robot = formulaire.querySelector('.robot')
	let jeton
	const prouver = () => jeton ||= new Promise((oui, non) => {
		const poser = () => turnstile.render(robot, {
			sitekey: robot.dataset.cle, theme: 'light', language: 'en', appearance: 'interaction-only',
			callback: oui, 'error-callback': () => { non(); return true }, 'unsupported-callback': non,
			'before-interactive-callback': () => robot.classList.add('doute'), 'after-interactive-callback': () => robot.classList.remove('doute')
		})
		if (window.turnstile) return poser()
		const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
		s.onerror = non; s.onload = poser; document.head.append(s)
	}).catch(() => { oublier(); throw 0 })
	const oublier = () => { jeton = null; if (window.turnstile) turnstile.remove(robot); robot.replaceChildren(); robot.classList.remove('doute') } // une preuve ne sert qu'une fois
	formulaire.addEventListener('focusin', () => prouver().catch(() => {}), { once: true })
	formulaire.noValidate = true
	formulaire.addEventListener('submit', async e => {
		e.preventDefault()
		if (!email.reportValidity()) return
		if (!choix.some(c => c.checked)) { // oublié : on le demande avec nos mots, pas ceux du navigateur
			const z = document.querySelector('.choix'); z.classList.remove('oubli'); void z.offsetWidth; z.classList.add('oubli')
			petit.textContent = petit.dataset.choix; choix[0].focus(); return
		}
		bouton.disabled = true
		try {
			await prouver()
			const r = await fetch(formulaire.action + '?isAjax=1', { method: 'POST', body: new FormData(formulaire) })
			if (!(await r.json()).success) throw 0
			montrer('merci')
		} catch { petit.textContent = petit.dataset.rate; bouton.disabled = false; oublier() }
	})
	// Brevo ramène ici après le clic dans l'e-mail (?oui)
	const retour = ['merci', 'oui'].find(n => new URLSearchParams(location.search).has(n))
	if (retour) montrer(retour)
})()
