const fs = require("fs");
const path = require("path");

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name)) {
      let c = fs.readFileSync(p, "utf8");
      const o = c;
      const reps = [
        [/MemberRole\.owner/g, "MemberRole.admin"],
        [/requireRole\("owner"\)/g, 'requireRole("admin")'],
        [/requireRole\(\["owner", "reception"\]\)/g, 'requireRole(["admin"])'],
        [
          /requireRole\(\["owner", "reception", "barber"\]\)/g,
          'requireRole(["admin", "barber"])',
        ],
        [/requireRole\(\["owner"\]\)/g, 'requireRole(["admin"])'],
        [/role === MemberRole\.owner/g, "role === MemberRole.admin"],
        [/target\.role === MemberRole\.owner/g, "target.role === MemberRole.admin"],
        [/role === "owner"/g, 'role === "admin"'],
        [/role !== "owner"/g, 'role !== "admin"'],
        [/member\.role !== "owner"/g, 'member.role !== "admin"'],
        [/"owner", "reception", "barber"/g, '"admin", "barber"'],
        [/"owner", "reception"/g, '"admin"'],
        [/roles: \["owner"\]/g, 'roles: ["admin"]'],
        [/role: "owner"/g, 'role: "admin"'],
        [/role === "reception"/g, 'role === "admin"'],
        [/role === 'reception'/g, "role === 'admin'"],
        [/\| role === "reception"/g, ''],
        [/type MemberRole = "owner" \| "reception" \| "barber"/g, 'type MemberRole = "admin" | "barber"'],
      ];
      for (const [a, b] of reps) c = c.replace(a, b);
      if (c !== o) fs.writeFileSync(p, c);
    }
  }
}

walk(path.join(__dirname, "..", "src"));
console.log("patch-roles done");