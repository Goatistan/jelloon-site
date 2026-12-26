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
		if (getComputedStyle(toile).position === 'static') return // le style n'est pas encore là : Safari mesurait 300 x 150, et les bulles s'étiraient sur tout l'écran (vu par Maxime, 26/12/2026)
		const l = toile.clientWidth, h = toile.clientHeight, d = Math.min(devicePixelRatio || 1, 2)
		if (l === L && h === H && toile.width === Math.floor(l * d)) return
		if (matchMedia('(hover: none)').matches && l === L && h < H && H - h < 420 && document.activeElement.tagName === 'INPUT') return // le clavier du téléphone
		const neuf = !L || Math.abs(l - L) > 80
		L = l; H = h; toile.width = L * d; toile.height = H * d; g.setTransform(d, 0, 0, d, 0, 0)
		if (neuf) remplir()
		dessiner() // changer la taille efface le canvas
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
	function feter() { if (!L) return void requestAnimationFrame(feter); for (let i = 0; i < 130; i++) gouttes.push({ x: L * hasard(.05, .95), y: H + hasard(0, 80), vx: hasard(-90, 90), vy: -hasard(.7, 1.55) * Math.max(H, 600), poids: 620, r: hasard(4, 13), c: teinte(5), vie: 1, duree: hasard(1.8, 3) }) }

	function image1(t) {
		const dt = Math.min((t - avant) / 1000, 1 / 30); avant = t
		if (dt > 0) avancer(dt)
		dessiner(); boucle = requestAnimationFrame(image1)
	}
	function marche() { cancelAnimationFrame(boucle); if (calme.matches || document.hidden) return dessiner(); avant = performance.now(); boucle = requestAnimationFrame(image1) }

	addEventListener('resize', taille); new ResizeObserver(taille).observe(toile); document.addEventListener('visibilitychange', marche); calme.addEventListener('change', marche)
	addEventListener('pointermove', e => { if (e.pointerType === 'mouse') doigt = { x: e.clientX, y: e.clientY } })
	document.documentElement.addEventListener('pointerleave', () => { doigt = null })
	toile.addEventListener('click', e => {
		if (calme.matches) return
		const haut = toile.getBoundingClientRect().top // au téléphone, le ciel défile avec la page
		for (let i = bulles.length - 1; i >= 0; i--) { const b = bulles[i]; if (!b.loin && Math.hypot(b.x - e.clientX, b.y - e.clientY + haut) < b.r * 1.05) return eclater(b) }
	})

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
	// l'anti-robot de Cloudflare (Turnstile, 25/12/2026) : son script arrive quand on commence à écrire, il ne vérifie qu'à l'envoi (rien ne bouge
	// pendant la saisie) et ne se montre que s'il a un doute. Jamais d'attente muette : sans réponse au bout de 15 s, on le dit
	const robot = formulaire.querySelector('.robot')
	let script, envoi = false
	const charger = () => script = script || new Promise((oui, non) => {
		const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
		s.onload = oui; s.onerror = () => { script = null; s.remove(); non() }; document.head.append(s)
	})
	const montrerCase = () => {
		petit.textContent = petit.dataset.robot; robot.scrollIntoView({ block: 'center', behavior: 'smooth' })
		robot.classList.remove('oubli'); void robot.offsetWidth; robot.classList.add('oubli')
	}
	const prouver = () => new Promise((oui, non) => {
		let minuteur, fini = false
		const rater = () => { fini = true; clearTimeout(minuteur); non() }, attendre = () => { clearTimeout(minuteur); minuteur = setTimeout(rater, 15000) }
		attendre()
		charger().then(() => fini || turnstile.render(robot, {
			sitekey: robot.dataset.cle, theme: 'light', language: 'en', appearance: 'interaction-only',
			callback: () => { clearTimeout(minuteur); oui() }, 'error-callback': () => { rater(); return true }, 'unsupported-callback': rater,
			'before-interactive-callback': () => { clearTimeout(minuteur); robot.classList.add('doute'); montrerCase() },
			'after-interactive-callback': () => { robot.classList.remove('doute'); petit.textContent = promesse; attendre() }
		})).catch(rater)
	})
	const oublier = () => { if (window.turnstile && robot.childElementCount) turnstile.remove(robot); robot.replaceChildren(); robot.classList.remove('doute') } // une preuve ne sert qu'une fois
	formulaire.addEventListener('focusin', () => charger().catch(() => {}), { once: true })
	// clavier ouvert, l'iPhone pose l'adresse du site au-dessus des touches et avale les touchers à cette hauteur (vu le 25/12/2026) : le bouton reste plus haut
	const ecran = window.visualViewport
	if (ecran) {
		let repos
		const remonter = () => {
			if (document.activeElement !== email) return
			const haut = ecran.pageTop - scrollY // Safari compte offsetTop depuis le haut de la page, pas de l'écran
			const trop = bouton.getBoundingClientRect().bottom + 16 - haut - ecran.height, place = email.getBoundingClientRect().top - 12 - haut
			if (trop > 0 && place > 0) scrollBy({ top: Math.min(trop, place), behavior: 'smooth' })
		}
		ecran.addEventListener('resize', () => { clearTimeout(repos); repos = setTimeout(remonter, 250) })
	}
	formulaire.noValidate = true
	formulaire.addEventListener('submit', async e => {
		e.preventDefault()
		if (envoi) { if (robot.classList.contains('doute')) montrerCase(); return }
		if (!email.reportValidity()) return
		if (!choix.some(c => c.checked)) { // oublié : on le demande avec nos mots, pas ceux du navigateur
			const z = document.querySelector('.choix'); z.classList.remove('oubli'); void z.offsetWidth; z.classList.add('oubli')
			petit.textContent = petit.dataset.choix; choix[0].focus(); return
		}
		envoi = true; bouton.classList.add('attend'); bouton.setAttribute('aria-busy', 'true'); petit.textContent = promesse; email.blur()
		try {
			await prouver()
			const r = await fetch(formulaire.action + '?isAjax=1', { method: 'POST', body: new FormData(formulaire), signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined })
			if (!(await r.json()).success) throw 0
			montrer('merci')
		} catch { petit.textContent = petit.dataset.rate; oublier() }
		envoi = false; bouton.classList.remove('attend'); bouton.removeAttribute('aria-busy')
	})
	// Brevo ramène ici après le clic dans l'e-mail (?oui)
	const retour = ['merci', 'oui'].find(n => new URLSearchParams(location.search).has(n))
	if (retour) montrer(retour)
})()
