function validateAndFilter(data) {
  const valid = [];
  const invalid_entries = [];
  const seen = new Set();
  const duplicate_edges = [];

  for (let raw of data) {
    const entry = raw.trim(); 

    // Regex: single uppercase letter -> single uppercase letter
    const pattern = /^([A-Z])->([A-Z])$/;
    const match = entry.match(pattern);

    if (!match || match[1] === match[2]) {
      // self-loop (A->A) or doesn't match pattern = invalid
      invalid_entries.push(raw.trim() === raw ? raw : raw); 
      continue;
    }

    // Check duplicate
    if (seen.has(entry)) {
      if (!duplicate_edges.includes(entry)) {
        duplicate_edges.push(entry);
      }
      continue;
    }

    seen.add(entry);
    valid.push(entry);
  }

  return { valid, invalid_entries, duplicate_edges };
}

function buildGraph(validEdges) {
  const children = {}; 
  const parentOf = {}; 

  for (let edge of validEdges) {
    const [parent, child] = edge.split('->');

    if (parentOf[child] !== undefined) continue;

    parentOf[child] = parent;

    if (!children[parent]) children[parent] = [];
    children[parent].push(child);
  }

  const allNodes = new Set();
  for (let edge of validEdges) {
    const [p, c] = edge.split('->');
    allNodes.add(p);
    allNodes.add(c);
  }

  return { children, parentOf, allNodes };
}

function getGroups(allNodes, validEdges) {
  const parent = {};
  for (let n of allNodes) parent[n] = n;

  function find(x) {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }

  function union(a, b) {
    parent[find(a)] = find(b);
  }

  for (let edge of validEdges) {
    const [p, c] = edge.split('->');
    union(p, c);
  }

  const groups = {};
  for (let n of allNodes) {
    const root = find(n);
    if (!groups[root]) groups[root] = new Set();
    groups[root].add(n);
  }

  return Object.values(groups).map(s => [...s]);
}


function hasCycle(nodes, children) {
  const visited = new Set();
  const stack = new Set();

  function dfs(node) {
    if (stack.has(node)) return true;  
    if (visited.has(node)) return false;
    visited.add(node);
    stack.add(node);
    for (let child of (children[node] || [])) {
      if (dfs(child)) return true;
    }
    stack.delete(node);
    return false;
  }

  for (let node of nodes) {
    if (dfs(node)) return true;
  }
  return false;
}

function buildTree(node, children, visited = new Set()) {
  if (visited.has(node)) return {};
  visited.add(node);
  const obj = {};
  for (let child of (children[node] || [])) {
    obj[child] = buildTree(child, children, visited);
  }
  return obj;
}

function getDepth(node, children, memo = {}) {
  if (memo[node] !== undefined) return memo[node];
  const kids = children[node] || [];
  if (kids.length === 0) return (memo[node] = 1);
  memo[node] = 1 + Math.max(...kids.map(k => getDepth(k, children, memo)));
  return memo[node];
}

function processData(data) {
  const { valid, invalid_entries, duplicate_edges } = validateAndFilter(data);
  const { children, parentOf, allNodes } = buildGraph(valid);
  const groups = getGroups(allNodes, valid);

  const hierarchies = [];

  for (let group of groups) {
    const roots = group.filter(n => parentOf[n] === undefined);

    let root;
    if (roots.length === 0) {
      root = [...group].sort()[0];
    } else {
      root = roots.sort()[0]; 
    }

    const cycle = hasCycle(group, children);

    if (cycle) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
    } else {
      const tree = { [root]: buildTree(root, children) };
      const depth = getDepth(root, children);
      hierarchies.push({ root, tree, depth });
    }
  }

  // Summary
  const nonCyclic = hierarchies.filter(h => !h.has_cycle);
  const cyclic = hierarchies.filter(h => h.has_cycle);

  let largest_tree_root = '';
  if (nonCyclic.length > 0) {
    const sorted = [...nonCyclic].sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root.localeCompare(b.root); // lex tiebreaker
    });
    largest_tree_root = sorted[0].root;
  }

  return {
    user_id: "pradnish",      
    email_id: "pradnish@srmap.edu.in",     
    college_roll_number: "AP23110011198", 
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees: nonCyclic.length,
      total_cycles: cyclic.length,
      largest_tree_root
    }
  };
}

module.exports = { processData };