document.addEventListener('DOMContentLoaded', function() {
    
    // Mobile menu toggle
    const menuBtn = document.getElementById('menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if(menuBtn && mobileMenu) {
        menuBtn.addEventListener('click', function() {
            const isHidden = mobileMenu.classList.toggle('hidden');
            menuBtn.setAttribute('aria-expanded', String(!isHidden));
        });
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ladderStart = document.querySelector('.ladder-start');
    const ladder = document.querySelector('.site-ladder');
    const ladderNavigation = document.querySelector('.ladder-navigation');
    const ladderChat = document.querySelector('.ladder-chat');
    const ladderMenu = document.getElementById('ladder-menu');
    const student = ladder?.querySelector('.ladder-student');
    const nav = document.querySelector('.nav-shell');
    let menuPinned = false;
    let menuCloseTimer;

    function closeLadderMenu() {
        clearTimeout(menuCloseTimer);
        menuPinned = false;
        if (ladderMenu && ladderChat) {
            ladderMenu.hidden = true;
            ladderChat.setAttribute('aria-expanded', 'false');
        }
    }

    function positionLadderNavigation() {
        if (!student || !ladderNavigation || !ladderChat || !ladderMenu || ladder.hidden) return;

        const safeTop = Math.max(0, nav?.getBoundingClientRect().bottom ?? 0) + 8;
        const safeBottom = window.innerHeight - 8;
        const aboveStudent = student.getBoundingClientRect().top - ladderChat.offsetHeight - 8;
        ladderNavigation.classList.toggle('is-below-student', aboveStudent < safeTop);

        const trigger = ladderChat.getBoundingClientRect();
        ladderNavigation.classList.toggle('tooltip-below', trigger.top < safeTop + 32);
        if (ladderMenu.hidden) return;

        ladderMenu.style.maxHeight = Math.max(0, safeBottom - safeTop) + 'px';
        const menuHeight = ladderMenu.offsetHeight;
        const preferredTop = trigger.top + menuHeight > safeBottom ? trigger.bottom - menuHeight : trigger.top;
        const menuTop = Math.max(safeTop, Math.min(preferredTop, safeBottom - menuHeight));
        ladderMenu.style.setProperty('--ladder-menu-offset', menuTop - trigger.top + 'px');
        ladderMenu.classList.toggle('is-scrollable', ladderMenu.scrollHeight > ladderMenu.clientHeight);
    }

    if (ladderNavigation && ladderChat && ladderMenu) {
        function openLadderMenu() {
            clearTimeout(menuCloseTimer);
            if (!ladderMenu.hidden) return;
            ladderMenu.hidden = false;
            ladderChat.setAttribute('aria-expanded', 'true');

            positionLadderNavigation();
        }

        ladderNavigation.addEventListener('pointerenter', (event) => {
            if (event.pointerType === 'mouse' && !ladder?.classList.contains('is-climbing')) {
                openLadderMenu();
            }
        });
        ladderNavigation.addEventListener('pointerleave', (event) => {
            if (event.pointerType === 'mouse' && !menuPinned && !ladderMenu.contains(document.activeElement)) {
                menuCloseTimer = setTimeout(closeLadderMenu, 160);
            }
        });
        ladderChat.addEventListener('click', (event) => {
            if (menuPinned || (event.detail === 0 && !ladderMenu.hidden)) {
                closeLadderMenu();
            } else {
                menuPinned = true;
                openLadderMenu();
            }
        });
        ladderNavigation.addEventListener('focusout', (event) => {
            if (!ladderNavigation.contains(event.relatedTarget)) closeLadderMenu();
        });
        document.addEventListener('pointerdown', (event) => {
            if (!ladderNavigation.contains(event.target)) closeLadderMenu();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !ladderMenu.hidden) {
                if (ladderNavigation.contains(document.activeElement)) ladderChat.focus({ preventScroll: true });
                closeLadderMenu();
            }
        });
    }

    // Match the character's position to the page position between section headings.
    if (ladder && ladderMenu && ladderStart && student) {
        const destinations = [...ladderMenu.querySelectorAll('a[href^="#"]:not([href="#home"])')]
            .map((link) => document.getElementById(link.hash.slice(1)))
            .filter(Boolean);
        let stops = [];
        let studentTravel;
        let frame;
        let idleTimer;

        function placeStudent() {
            const scroll = Math.max(0, window.scrollY);
            const nextIndex = stops.findIndex((stop) => stop.scroll > scroll);
            let position = stops[stops.length - 1].travel;

            if (nextIndex > 0) {
                const previous = stops[nextIndex - 1];
                const next = stops[nextIndex];
                const progress = (scroll - previous.scroll) / (next.scroll - previous.scroll);
                position = previous.travel + (next.travel - previous.travel) * progress;
            }

            if (position === studentTravel) return false;
            studentTravel = position;
            ladder.style.setProperty('--student-travel', position + 'px');
            return true;
        }

        function measureLadder() {
            const pageY = (element) => {
                let top = 0;
                for (let parent = element; parent; parent = parent.offsetParent) {
                    top += parent.offsetTop;
                }
                return top;
            };
            const firstRung = pageY(ladderStart) + ladderStart.offsetHeight;
            const scrollPadding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
            const maxScroll = Math.max(0, document.body.offsetHeight - window.innerHeight);
            const studentHeight = student.getBoundingClientRect().height;

            stops = [{ scroll: 0, travel: 0 }, ...destinations.map((target) => {
                const heading = target.querySelector('h1, h2, h3') || target;
                return {
                    scroll: Math.min(maxScroll, Math.max(0, pageY(target) - scrollPadding)),
                    travel: Math.max(0, pageY(heading) - firstRung),
                };
            })];

            ladder.style.top = firstRung + 'px';
            ladder.style.height = stops[stops.length - 1].travel + studentHeight + 'px';
            placeStudent();
            positionLadderNavigation();
        }

        document.body.classList.add('has-site-ladder');
        ladder.hidden = false;
        measureLadder();

        window.addEventListener('scroll', () => {
            if (frame !== undefined) return;
            frame = requestAnimationFrame(() => {
                frame = undefined;
                if (placeStudent() && !reducedMotion.matches) {
                    ladder.classList.add('is-climbing');
                    clearTimeout(idleTimer);
                    idleTimer = setTimeout(() => ladder.classList.remove('is-climbing'), 160);
                }
                positionLadderNavigation();
            });
        }, { passive: true });
        window.addEventListener('resize', measureLadder);
        if ('ResizeObserver' in window) {
            const observer = new ResizeObserver(measureLadder);
            observer.observe(document.body);
            observer.observe(ladderStart);
            if (nav) observer.observe(nav);
        }
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (event) => {
            const target = document.getElementById(anchor.hash.slice(1));
            if (!target || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }

            event.preventDefault();
            closeLadderMenu();
            mobileMenu?.classList.add('hidden');
            menuBtn?.setAttribute('aria-expanded', 'false');
            if (location.hash !== anchor.hash) {
                history.pushState(null, '', anchor.hash);
            }

            ladderMenu?.querySelector('.is-selected')?.classList.remove('is-selected');
            [...(ladderMenu?.querySelectorAll('a') || [])]
                .find((link) => link.hash === anchor.hash)?.classList.add('is-selected');

            const heading = target.querySelector('h1, h2, h3') || target;
            heading.setAttribute('tabindex', '-1');
            heading.focus({ preventScroll: true });
            const behavior = reducedMotion.matches ? 'auto' : 'smooth';
            if (target.id === 'home') {
                window.scrollTo({ top: 0, behavior });
            } else {
                target.scrollIntoView({ behavior });
            }
        });
    });

    // Set current year in footer
    const currentYearEl = document.getElementById('current-year');
    if(currentYearEl) {
        currentYearEl.textContent = new Date().getFullYear();
    }

    const profilePhoto = document.getElementById('profile-photo-dialog');
    const profilePhotoTrigger = document.querySelector('.profile-photo-trigger');
    if (profilePhoto && profilePhotoTrigger) {
        profilePhotoTrigger.addEventListener('click', () => {
            profilePhoto.showModal();
        });
    }

    const studentFigure = document.querySelector('.ladder-student');
    if (studentFigure) {
        const greetingObserver = 'IntersectionObserver' in window
            ? new IntersectionObserver((entries) => {
                entries.forEach(({ isIntersecting, intersectionRatio, target }) => {
                    target.classList.toggle('is-greeting', isIntersecting && intersectionRatio >= 0.5);
                });
            }, { threshold: 0.5 })
            : null;

        let openGreeting;
        function closeGreeting() {
            if (!openGreeting) return;
            openGreeting.actions.hidden = true;
            openGreeting.trigger.setAttribute('aria-expanded', 'false');
            delete openGreeting.greeting.dataset.menuOpen;
            openGreeting = undefined;
        }

        document.addEventListener('pointerdown', (event) => {
            if (openGreeting && !openGreeting.controls.contains(event.target)) closeGreeting();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && openGreeting) {
                openGreeting.trigger.focus({ preventScroll: true });
                closeGreeting();
            }
        });

        document.querySelectorAll('[data-greeter]').forEach((host) => {
            const greeting = document.createElement('div');
            greeting.className = 'section-greeter';

            const message = document.createElement('span');
            message.className = 'greeter-message';
            message.textContent = host.dataset.greeterMessage;
            message.setAttribute('aria-live', 'polite');

            const controls = document.createElement('div');
            controls.className = 'greeter-controls';
            const trigger = document.createElement('button');
            trigger.type = 'button';
            trigger.className = 'greeter-pose';
            trigger.setAttribute('aria-label', 'Interact with the character in ' + (host.querySelector('h2, h3')?.textContent || 'Home'));
            trigger.setAttribute('aria-expanded', 'false');

            const costume = document.createElement('span');
            costume.className = 'section-student';
            costume.append(...[...studentFigure.children].map((part) => part.cloneNode(true)));
            const reactor = document.createElement('span');
            reactor.className = 'greeter-reactor';
            reactor.setAttribute('aria-hidden', 'true');
            reactor.append(costume);
            trigger.append(reactor);

            const actions = document.createElement('div');
            actions.className = 'greeter-actions';
            actions.id = 'greeter-actions-' + host.dataset.greeter;
            actions.hidden = true;
            trigger.setAttribute('aria-controls', actions.id);
            const panel = { greeting, controls, trigger, actions };
            let reactionTimer;
            let replyTimer;

            function react(reaction, reply) {
                if (greeting.dataset.reaction !== reaction) {
                    clearTimeout(reactionTimer);
                    greeting.dataset.reaction = reaction;
                    reactionTimer = setTimeout(() => delete greeting.dataset.reaction, 650);
                }
                if (reply) {
                    clearTimeout(replyTimer);
                    message.textContent = reply;
                    replyTimer = setTimeout(() => {
                        message.textContent = host.dataset.greeterMessage;
                    }, 1600);
                }
            }

            [
                { label: 'Wave', reaction: 'wave', reply: 'Nice to meet you!' },
                { label: 'Jump', reaction: 'jump', reply: 'Whee!' },
            ].forEach(({ label, reaction, reply }) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = label;
                button.addEventListener('click', () => react(reaction, reply));
                actions.append(button);
            });
            trigger.addEventListener('pointerenter', (event) => {
                if (event.pointerType === 'mouse' && actions.hidden) react('tickle');
            });
            trigger.addEventListener('click', () => {
                if (openGreeting === panel) {
                    closeGreeting();
                    return;
                }
                closeGreeting();
                greeting.dataset.menuOpen = '';
                actions.hidden = false;
                trigger.setAttribute('aria-expanded', 'true');
                openGreeting = panel;
            });
            controls.addEventListener('focusout', (event) => {
                if (openGreeting === panel && !controls.contains(event.relatedTarget)) closeGreeting();
            });

            const stage = document.createElement('div');
            stage.className = 'greeter-stage';
            controls.append(trigger, actions);
            stage.append(message, controls);
            greeting.append(stage);
            host.append(greeting);
            greetingObserver?.observe(greeting);
        });
    }

    // Reading progress bar
    const scrollProgress = document.getElementById('scroll-progress');
    if (scrollProgress) {
        window.addEventListener('scroll', () => {
            const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
            scrollProgress.style.width = `${progress}%`;
        });
    }

    // IntersectionObserver for animations on scroll
    const animatedElements = document.querySelectorAll('.card-hover, .timeline-item');
    if (!reducedMotion.matches && "IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });

        animatedElements.forEach(element => {
            element.style.opacity = '0';
            element.style.transform = 'translateY(20px)';
            element.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            observer.observe(element);
        });
    }

    // Use the visible card title and technology badges in both search and details.
    const projectCards = [...document.querySelectorAll('#projects-grid .project-card')];
    const modal = document.getElementById('project-modal');
    if (modal) {
        const modalTitle = document.getElementById('modal-title');
        const modalDesc = document.getElementById('modal-desc');
        const modalImage = document.getElementById('modal-image');
        const modalTags = document.getElementById('modal-tags');
        const modalButtons = document.getElementById('modal-buttons');
        const caseStudies = [...modal.querySelectorAll('.case-study[id]')];
        const demos = [...modal.querySelectorAll('.case-study video')];

        modal.querySelectorAll('[data-demo-time]').forEach((button) => {
            const demo = document.getElementById(button.getAttribute('aria-controls'));
            button.addEventListener('click', () => {
                demo.currentTime = Number(button.dataset.demoTime);
                demo.play().catch(() => {
                    if (modal.open) demo.focus();
                });
                const playerBounds = demo.getBoundingClientRect();
                const modalBounds = modal.getBoundingClientRect();
                if (playerBounds.top < modalBounds.top || playerBounds.bottom > modalBounds.bottom) {
                    demo.focus({ preventScroll: true });
                    demo.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
                }
            });
        });
        modal.addEventListener('close', () => demos.forEach((demo) => demo.pause()));

        projectCards.forEach((card) => {
            card.querySelector('.view-details-btn').addEventListener('click', () => {
                const title = card.querySelector('h3').textContent;
                const image = card.querySelector('.project-card-image');
                const caseStudyId = card.dataset.caseStudy;
                modalTitle.textContent = title;
                modalDesc.textContent = card.dataset.projectDescription;
                caseStudies.forEach((caseStudy) => {
                    caseStudy.hidden = caseStudy.id !== caseStudyId;
                });
                modalImage.parentElement.hidden = !image || Boolean(caseStudyId);
                if (!modalImage.parentElement.hidden) {
                    modalImage.src = image.src;
                    modalImage.alt = image.alt;
                } else {
                    modalImage.removeAttribute('src');
                    modalImage.alt = '';
                }

                const tags = card.querySelectorAll('.project-stack li');
                modalTags.replaceChildren(...[...tags].map((tag) => tag.cloneNode(true)));
                const links = [...card.querySelectorAll('[data-modal-link]')].map((link) => {
                    const copy = link.cloneNode(true);
                    copy.classList.add('modal-button', 'live-demo');
                    return copy;
                });
                modalButtons.replaceChildren(...links);
                modalButtons.hidden = links.length === 0;

                modal.showModal();
                modal.scrollTop = 0;
            });
        });

    }

    document.querySelectorAll('dialog').forEach((dialog) => {
        dialog.addEventListener('click', (event) => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom) {
                dialog.close();
            }
        });
    });

    const filterBtns = document.querySelectorAll('.filter-btn');
    const projectSearch = document.getElementById('project-search');
    const projectEmpty = document.getElementById('project-empty');
    const normalizeSearch = (value) => value.toLowerCase().replace(/['\u2019]/g, '').trim();
    let activeFilter = 'all';

    function filterProjects() {
        const terms = normalizeSearch(projectSearch.value).split(/\s+/);
        let matchCount = 0;

        projectCards.forEach((card) => {
            const categoryMatches = activeFilter === 'all' || card.dataset.category.split(' ').includes(activeFilter);
            const title = card.querySelector('h3').textContent;
            const tags = [...card.querySelectorAll('.project-stack li')].map((tag) => tag.textContent).join(' ');
            const searchText = normalizeSearch(title + ' ' + tags);
            const matches = categoryMatches && terms.every((term) => searchText.includes(term));
            card.classList.toggle('project-hidden', !matches);
            matchCount += Number(matches);
        });
        projectEmpty.hidden = matchCount !== 0;
    }

    if (projectSearch && projectEmpty) {
        filterBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                filterBtns.forEach((item) => {
                    item.classList.toggle('active', item === btn);
                    item.setAttribute('aria-pressed', String(item === btn));
                });
                activeFilter = btn.dataset.filter;
                filterProjects();
            });
        });
        projectSearch.addEventListener('input', filterProjects);
        filterProjects();
    }

    // Combined On Scroll Functions
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    if (nav && sections.length > 0 && navLinks.length > 0) {
        window.addEventListener('scroll', function() {
            // Add shadow to navbar
            if (window.scrollY > 10) {
                nav.classList.add('shadow-md');
            } else {
                nav.classList.remove('shadow-md');
            }

            // Highlight active nav link
            let current = '';
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                if (window.pageYOffset >= sectionTop - 90) { // Offset 90px
                    current = section.getAttribute('id');
                }
            });

            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href').substring(1) === current) {
                    link.classList.add('active');
                }
            });
        });
    }
});
