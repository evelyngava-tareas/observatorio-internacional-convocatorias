
const $ = s => document.querySelector(s);

let data;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

const date = s => s
    ? new Intl.DateTimeFormat('es-EC', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(new Date(s + 'T12:00:00'))
    : 'Por confirmar';

const cls = s => String(s || '').toLowerCase().replaceAll(' ', '-');


function bars(target, items, max) {
    $(target).innerHTML = items.map((x, i) => `
        <div class="bar">
            <span>${esc(x.name)}</span>
            <div class="track">
                <div class="fill ${target === '#statusChart'
                    ? ['green', 'amber', 'pink', 'blue'][i] || ''
                    : i === 0 ? 'green' : i === 1 ? 'amber' : ''}"
                     style="width:${Math.max(0, x.value / max * 100)}%">
                </div>
            </div>
            <b>${x.value}</b>
        </div>
    `).join('');
}


function catalog() {
    const q = $('#searchInput').value.toLowerCase();
    const st = $('#statusFilter').value;
    const tp = $('#typeFilter').value;

    const rows = data.opportunities.filter(x =>
        (!q || [
            x['Nombre de la convocatoria'],
            x['Institución u organismo convocante'],
            x['Área temática principal']
        ].join(' ').toLowerCase().includes(q)) &&
        (st === 'all' || x['Estado de vigencia'] === st) &&
        (tp === 'all' || x['Tipo de oportunidad'] === tp)
    );

    $('#opportunityTable').innerHTML = rows.length
        ? rows.map(x => `
            <tr>
                <td>${esc(x['Nombre de la convocatoria'])}</td>
                <td>${esc(x['Institución u organismo convocante'])}</td>
                <td>${esc(x['Área temática principal'] || 'Por confirmar')}</td>
                <td>${date(x['Fecha de cierre'])}</td>
                <td>
                    <span class="pill ${cls(x['Estado de vigencia'])}">
                        ${esc(x['Estado de vigencia'])}
                    </span>
                </td>
                <td>
                    ${x['Link oficial de la convocatoria']?.startsWith('http')
                        ? `<a href="${esc(x['Link oficial de la convocatoria'])}"
                             target="_blank" rel="noopener">Consultar ↗</a>`
                        : 'Por confirmar'}
                </td>
            </tr>
        `).join('')
        : '<tr><td colspan="6">No se encontraron registros.</td></tr>';

    $('#resultsCount').textContent =
        `Mostrando ${rows.length} de ${data.opportunities.length} registros.`;
}


function render() {
    const s = data.summary;
    const c = s.statusCounts;

    $('#total').textContent = s.total;
    $('#open').textContent = c.Vigente || 0;
    $('#confirm').textContent = c['Por confirmar'] || 0;
    $('#monitor').textContent = c['Monitoreo Estratégico'] || 0;
    $('#lastUpdate').textContent = date(s.reviewDate);

    bars(
        '#statusChart',
        Object.entries(c).map(([name, value]) => ({ name, value })),
        s.total
    );

    bars(
        '#priorityChart',
        [
            { name: 'Alta', value: s.highPriority },
            { name: 'Media', value: s.mediumPriority },
            { name: 'Baja', value: s.lowPriority }
        ],
        15
    );

    const types = [
        ...new Set(
            data.opportunities
                .map(x => x['Tipo de oportunidad'])
                .filter(Boolean)
        )
    ].sort();

    $('#typeFilter').innerHTML =
        '<option value="all">Todos los tipos</option>' +
        types.map(t =>
            `<option value="${esc(t)}">${esc(t)}</option>`
        ).join('');

    catalog();

    const monitor = data.opportunities.filter(
        x => x['Estado de vigencia'] === 'Monitoreo Estratégico'
    );

    $('#monitorGrid').innerHTML = monitor.map(x => `
        <article class="monitor-card">
            <h3>${esc(x['Nombre de la convocatoria'])}</h3>
            <p>${esc(x['Área temática principal'] || 'Iniciativa estratégica')}</p>
            ${x['Link oficial de la convocatoria']?.startsWith('http')
                ? `<a href="${esc(x['Link oficial de la convocatoria'])}"
                     target="_blank" rel="noopener">Fuente oficial ↗</a>`
                : '<small>Por confirmar en fuente oficial</small>'}
        </article>
    `).join('');


$('#priorityGrid').innerHTML = data.prioritization.map(x => `
    <article class="priority-card">
        <h3>${esc(x.name)}</h3>

        <span class="pill ${cls(x.priority)}">
            Prioridad ${esc(x.priority || 'Por definir')}
        </span>

        <p><b>Unidad responsable:</b>
            ${esc(x.unit || 'Por definir')}
        </p>

        <p><b>Pertinencia:</b>
            ${esc(x.relevance || 'Por confirmar')}
        </p>

        <p><b>Viabilidad:</b>
            ${esc(x.viability || 'Por confirmar')}
        </p>

        <p><b>Beneficio esperado:</b>
            ${esc(x.benefit || 'Por confirmar')}
        </p>

        <p><b>Impacto institucional:</b>
            ${esc(x.impact || 'Por confirmar')}
        </p>

        <p><b>Responsable:</b>
            ${esc(x.responsible || 'Por definir')}
        </p>

        <p><b>Fecha límite interna:</b>
            ${esc(x.internalDeadline || 'Por definir')}
        </p>

        <p><b>Acción recomendada:</b>
            ${esc(x.action || 'Revisar bases oficiales')}
        </p>
    </article>
`).join('');



    // ALERTAS: utilizar la fecha actual del equipo
    const now = new Date();
    now.setHours(12, 0, 0, 0);

    const up = data.opportunities
        .filter(x =>
            x['Fecha de cierre'] &&
            x['Estado de vigencia'] !== 'Vencida'
        )
        .sort((a, b) =>
            a['Fecha de cierre'].localeCompare(b['Fecha de cierre'])
        );

    const ranges = [15, 30, 60, 90];

    $('#alertSummary').innerHTML =
        ranges.map(n => `
            <div class="chip">
                <small>Cierres en menos de ${n} días</small>
                <b>${up.filter(x =>
                    (new Date(x['Fecha de cierre'] + 'T12:00:00') - now)
                    / 86400000 < n
                ).length}</b>
            </div>
        `).join('') +
        `
            <div class="chip">
                <small>Sin fecha confirmada</small>
                <b>${data.opportunities.filter(
                    x => !x['Fecha de cierre']
                ).length}</b>
            </div>
        `;

    $('#alertTable').innerHTML = up.map(x => {
        const days = Math.ceil(
            (new Date(x['Fecha de cierre'] + 'T12:00:00') - now)
            / 86400000
        );

        const u = days < 15 ? 'Crítica'
            : days < 30 ? 'Alta'
            : days < 60 ? 'Media'
            : days < 90 ? 'Baja'
            : 'Planificación preventiva';

        return `
            <tr>
                <td>${esc(x['Nombre de la convocatoria'])}</td>
                <td>${date(x['Fecha de cierre'])}</td>
                <td>${days}</td>
                <td>${u}</td>
                <td>
                    <span class="pill ${cls(x['Estado de vigencia'])}">
                        ${esc(x['Estado de vigencia'])}
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}


async function init() {
    try {
        const r = await fetch('datos/observatorio.json');

        if (!r.ok) {
            throw Error('No se pudo leer observatorio.json');
        }

        data = await r.json();
        render();

    } catch (e) {
        console.error(e);

        $('#opportunityTable').innerHTML =
            '<tr><td colspan="6">No se pudieron cargar los datos. Abre el proyecto desde el servidor local.</td></tr>';
    }
}


// EVENTOS Y FILTROS
$('#searchInput').addEventListener('input', () => data && catalog());

$('#statusFilter').addEventListener('change', () => data && catalog());

$('#typeFilter').addEventListener('change', () => data && catalog());

$('#menuToggle').addEventListener('click', () =>
    $('#nav').classList.toggle('open')
);

document.querySelectorAll('#nav a').forEach(a =>
    a.addEventListener('click', () =>
        $('#nav').classList.remove('open')
    )
);


// INICIAR APLICACIÓN
init();