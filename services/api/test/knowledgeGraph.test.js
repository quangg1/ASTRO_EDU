const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const {
  parseUrn,
  urn,
  defaultUrnHref,
  buildKnowledgeGraph,
  getNeighbors,
  searchGraph,
  graphStats,
  matchConceptHints,
  projectCatalog,
  projectCalendarEvents,
} = require('@galaxies/contracts');
const { buildGraphFromSources } = require('../features/graph/lib/buildGraphFromSources');
const { planLessons, validate, findPrerequisiteCycles } = require('../scripts/graph-backfill');

const data = (f) => require(path.join(__dirname, '../data', f));

describe('URN', () => {
  it('parses and formats every kind used by the app', () => {
    assert.deepEqual(parseUrn('entity:planet-saturn'), { kind: 'entity', id: 'planet-saturn', urn: 'entity:planet-saturn' });
    assert.equal(urn.lpLesson('solar-system__orbits__beginner__0'), 'lesson:lp:solar-system__orbits__beginner__0');
    assert.equal(urn.courseLesson('thien-van-co-ban', 'bai-1'), 'lesson:course:thien-van-co-ban/bai-1');
    assert.equal(urn.pathNode('solar-system', 'orbits'), 'path:solar-system/orbits');
  });

  it('rejects malformed input', () => {
    for (const bad of ['', 'planet-saturn', 'unknown:x', 'entity:', 'entity:has space', 'lesson:foo', null, 42]) {
      assert.equal(parseUrn(bad), null, String(bad));
    }
  });

  it('gives a navigable href', () => {
    assert.equal(defaultUrnHref('entity:planet-mars'), '/explore?entity=planet-mars');
    assert.equal(defaultUrnHref('entity:sun'), '/explore');
    assert.equal(defaultUrnHref('concept:orbit'), '/tutorial/knowledge-map?c=orbit');
    assert.equal(defaultUrnHref('lesson:course:a/b'), '/courses/a/learn/b');
    assert.equal(defaultUrnHref('small-body:433'), '/explore?sb=433');
  });
});

describe('buildKnowledgeGraph / getNeighbors', () => {
  const nodes = [
    { urn: 'lesson:lp:l1', kind: 'lesson', title: 'Kepler', href: '/tutorial/m/n/l1' },
    { urn: 'lesson:lp:l2', kind: 'lesson', title: 'Quỹ đạo' },
    { urn: 'concept:orbit', kind: 'concept', title: 'Quỹ đạo' },
    { urn: 'entity:planet-mars', kind: 'entity', title: 'Sao Hỏa' },
  ];

  it('dedupes edges keeping the strongest source and drops dangling / unreviewed ones', () => {
    const index = buildKnowledgeGraph({
      nodes,
      edges: [
        { from: 'lesson:lp:l1', to: 'concept:orbit', type: 'explains', source: 'derived', weight: 0.5, reviewed: true },
        { from: 'lesson:lp:l1', to: 'concept:orbit', type: 'explains', source: 'cms', weight: 0.9, reviewed: true },
        { from: 'lesson:lp:l1', to: 'concept:ghost', type: 'explains', source: 'cms', weight: 1, reviewed: true },
        { from: 'entity:planet-mars', to: 'concept:orbit', type: 'illustrates', source: 'ai-suggested', weight: 1, reviewed: false },
      ],
    });
    assert.equal(index.edgeCount, 1);
    assert.equal(index.dangling.length, 1);
    const [edge] = index.adjacency.get('lesson:lp:l1');
    assert.equal(edge.edge.source, 'cms');
    assert.equal(edge.edge.weight, 0.9);
  });

  it('is bidirectional and labels the relation from the viewed node', () => {
    const index = buildKnowledgeGraph({
      nodes,
      edges: [{ from: 'lesson:lp:l1', to: 'concept:orbit', type: 'explains', source: 'cms', weight: 1, reviewed: true }],
    });
    const fromLesson = getNeighbors(index, 'lesson:lp:l1');
    assert.equal(fromLesson.groups[0].kind, 'concept');
    assert.equal(fromLesson.groups[0].items[0].relationVi, 'Khái niệm trong bài');
    const fromConcept = getNeighbors(index, 'concept:orbit');
    assert.equal(fromConcept.groups[0].items[0].urn, 'lesson:lp:l1');
    assert.equal(fromConcept.groups[0].items[0].href, '/tutorial/m/n/l1');
    assert.equal(fromConcept.groups[0].items[0].relationVi, 'Bài giảng giải');
  });

  it('suggests lessons through shared concepts when an entity has no direct lesson', () => {
    const index = buildKnowledgeGraph({
      nodes,
      edges: [
        { from: 'lesson:lp:l2', to: 'concept:orbit', type: 'explains', source: 'cms', weight: 1, reviewed: true },
        { from: 'entity:planet-mars', to: 'concept:orbit', type: 'illustrates', source: 'cms', weight: 1, reviewed: true },
      ],
    });
    const res = getNeighbors(index, 'entity:planet-mars');
    const lessons = res.groups.find((g) => g.kind === 'lesson');
    assert.equal(lessons.items[0].urn, 'lesson:lp:l2');
    assert.equal(lessons.items[0].inferred, true);
    assert.match(lessons.items[0].relationVi, /Cùng khái niệm/);
    assert.equal(getNeighbors(index, 'entity:planet-mars', { expandViaConcepts: false }).groups.some((g) => g.kind === 'lesson'), false);
  });

  it('returns an empty result for unknown nodes', () => {
    const index = buildKnowledgeGraph({ nodes, edges: [] });
    assert.deepEqual(getNeighbors(index, 'entity:nope'), { node: null, groups: [] });
  });

  it('searches without diacritics', () => {
    const index = buildKnowledgeGraph({ nodes, edges: [] });
    assert.equal(searchGraph(index, 'sao hoa')[0].urn, 'entity:planet-mars');
    assert.equal(searchGraph(index, 'q')[0], undefined);
  });
});

describe('projectors', () => {
  it('links moons to planets, spacecraft to visited planets, small bodies to the Sun', () => {
    const p = projectCatalog([
      { id: 'planet-saturn', name: 'Saturn', group: 'planets_moons' },
      { id: 'moon-titan', name: 'Titan', group: 'planets_moons', linkedPlanetName: 'Saturn' },
      { id: 'sc-cassini', name: 'Cassini', group: 'spacecraft', linkedPlanetName: 'Saturn' },
    ]);
    const has = (from, to, type) => p.edges.some((e) => e.from === from && e.to === to && e.type === type);
    assert.ok(has('entity:moon-titan', 'entity:planet-saturn', 'orbits'));
    assert.ok(has('entity:planet-saturn', 'entity:sc-cassini', 'visitedBy'));
    assert.ok(has('entity:planet-saturn', 'entity:sun', 'orbits'));
    assert.equal(p.nodes.find((n) => n.urn === 'entity:planet-saturn').title, 'Sao Thổ');
  });

  it('maps calendar event types to the concepts that explain them', () => {
    const p = projectCalendarEvents([{ eventId: 'ev1', titleVi: 'Nguyệt thực', type: 'lunar_eclipse', exploreTarget: 'moon-luna' }]);
    assert.ok(p.edges.some((e) => e.to === 'concept:lunar_eclipse' && e.type === 'illustrates'));
    assert.ok(p.edges.some((e) => e.to === 'entity:moon-luna' && e.type === 'about'));
  });

  it('matches entity hint keywords only to real concepts', () => {
    const out = matchConceptHints({ 'planet-saturn': ['Orbit', 'rings', 'quỹ đạo'] }, [
      { id: 'orbit', title: 'Quỹ đạo', aliases: [] },
    ]);
    assert.deepEqual(out, { 'planet-saturn': ['orbit'] });
  });
});

describe('seed data (data/graph + backfill)', () => {
  let input;
  before(() => {
    input = {
      concepts: data('concepts.json'),
      lp: data('learningPathDefault.json'),
      links: data('graph/lpLessonLinks.json'),
      conceptEdges: data('graph/conceptEdges.json').edges,
      entities: data('graph/catalogEntities.json').entities,
    };
  });

  it('mapping tables reference only real concepts / entities and prerequisites have no cycle', () => {
    const rows = planLessons(input.lp.modules, input.links);
    assert.deepEqual(validate({ ...input, rows }), []);
    assert.deepEqual(findPrerequisiteCycles(input.conceptEdges), []);
  });

  it('no lesson is left on the placeholder concept', () => {
    for (const r of planLessons(input.lp.modules, input.links)) {
      assert.ok(!r.nextConcepts.includes('astronomy_fundamentals'), r.lesson.id);
      assert.ok(r.nextConcepts.length > 0, r.lesson.id);
    }
  });

  it('the assembled graph connects learning content both ways', () => {
    const index = buildGraphFromSources({
      concepts: input.concepts,
      modules: input.lp.modules,
      entities: input.entities,
      entityHints: data('showcaseEntityConceptHints.json').hints,
    });
    const stats = graphStats(index);
    assert.ok(stats.edgesByType.explains >= 181, JSON.stringify(stats.edgesByType));
    assert.ok(stats.edgesByType.prerequisite > 200);
    assert.equal(stats.danglingCount, 0);

    const saturn = getNeighbors(index, 'entity:planet-saturn');
    const kinds = saturn.groups.map((g) => g.kind);
    assert.ok(kinds.includes('lesson') && kinds.includes('entity'), kinds.join());

    const sunLesson = getNeighbors(index, 'lesson:lp:solar-system__the-sun__beginner__0');
    const entities = sunLesson.groups.find((g) => g.kind === 'entity').items.map((i) => i.urn);
    assert.equal(entities[0], 'entity:sun');
    assert.ok(!entities.includes('entity:planet-earth'), 'bài Mặt Trời không còn trỏ sai sang Trái Đất');

    const kepler = getNeighbors(index, 'concept:keplers_third_law');
    const conceptItems = kepler.groups.find((g) => g.kind === 'concept').items;
    assert.ok(conceptItems.some((i) => i.relationVi === 'Nên biết trước'));
  });
});

describe('GET /api/graph routes', () => {
  it('validates the URN and returns grouped neighbours', async () => {
    // Router nạp jwtAuth; test chỉ cần route public + kiểm tra route Studio từ chối khi thiếu token.
    process.env.JWT_SECRET ||= 'test-secret';
    const express = require('express');
    const graphService = require('../features/graph/services/graphService');
    const { graphRouter } = require('../features/graph');
    const { errorMiddleware } = require('../shared/errors');
    const original = graphService.neighbors;
    graphService.neighbors = async ({ urn: u }) => {
      if (!parseUrn(u)) {
        const { AppError } = require('../shared/errors');
        throw AppError.badRequest('URN không hợp lệ');
      }
      return { node: { urn: u, kind: 'entity', title: 'Sao Thổ', href: '/explore?entity=planet-saturn' }, groups: [] };
    };
    const app = express();
    app.use('/api/graph', graphRouter);
    app.use(errorMiddleware);
    const server = app.listen(0);
    try {
      const base = `http://127.0.0.1:${server.address().port}/api/graph`;
      const ok = await fetch(`${base}/neighbors?urn=entity:planet-saturn`);
      assert.equal(ok.status, 200);
      assert.equal((await ok.json()).data.node.title, 'Sao Thổ');
      assert.match(ok.headers.get('cache-control'), /max-age=60/);
      const bad = await fetch(`${base}/neighbors?urn=nope`);
      assert.equal(bad.status, 400);
      const studio = await fetch(`${base}/stats`);
      assert.equal(studio.status, 401);
    } finally {
      graphService.neighbors = original;
      server.close();
    }
  });
});
