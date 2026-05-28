import type { Snippet } from "./snippet-types.js";

const timestamp = "2026-01-01T00:00:00.000Z";

function seed(
  id: string,
  title: string,
  content: string,
  category: string,
  tags: string[],
  description: string
): Snippet {
  return {
    id: `default-${id}`,
    title,
    content,
    category,
    tags,
    aliases: defaultAliases[id] ?? [],
    description,
    favorite: false,
    copyCount: 0,
    lastCopiedAt: "",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

const defaultAliases: Record<string, string[]> = {
  "git-status": ["gs"],
  "git-log-compact": ["glog"],
  "git-create-switch-branch": ["gco", "branch"],
  "git-feature-branch-placeholder": ["gco", "ticket", "branch"],
  "git-undo-last-commit-keep-changes": ["undo-commit"],
  "git-discard-file-changes": ["restore"],
  "git-stash-changes": ["stash"],
  "git-apply-latest-stash": ["stash-apply"],
  "git-delete-local-branch": ["branch-delete"],
  "git-prune-remote-branches": ["prune"],
  "npm-install": ["ni"],
  "npm-ci": ["nci"],
  "npm-run-build": ["nrb", "build"],
  "npm-clean-install": ["clean-install"],
  "npm-check-outdated": ["outdated"],
  "npm-version-bump": ["version"],
  "angular-serve": ["ngs"],
  "angular-build-production": ["ngb"],
  "angular-clear-cache": ["ng-cache"],
  "angular-run-lint": ["ng-lint"],
  "angular-generate-component": ["ng-g-c"],
  "angular-generate-service": ["ng-g-s"],
  "maven-clean-install": ["mci"],
  "maven-package-skip-tests": ["mps"],
  "maven-run-tests": ["mt"],
  "maven-dependency-tree": ["mdep"],
  "maven-spring-boot-run": ["bootrun"],
  "maven-spring-profile-placeholder": ["boot-profile"],
  "maven-build-profile": ["mprofile"],
  "docker-ps": ["dps"],
  "docker-ps-all": ["dpsa"],
  "docker-compose-up": ["dcu"],
  "docker-compose-down": ["dcd"],
  "docker-compose-logs-follow": ["dcl"],
  "docker-compose-rebuild": ["dcr"],
  "docker-system-prune-safe": ["prune"],
  "bash-list-files": ["ll"],
  "bash-find-text-recursively": ["grep"],
  "bash-find-files-by-name": ["find"],
  "bash-check-port-usage": ["port"],
  "bash-kill-process": ["kill"],
  "bash-show-disk-usage": ["df"],
  "bash-show-folder-size": ["du"],
  "powershell-check-port-usage": ["ps-port"],
  "windows-netstat-port-placeholder": ["netstat-port"],
  "powershell-kill-process": ["ps-kill"],
  "powershell-list-env-vars": ["env"],
  "powershell-current-path": ["pwd"],
  "powershell-test-network": ["tnc"],
  "curl-get-request": ["curl-get"],
  "curl-get-url-placeholder": ["curl-url"],
  "curl-post-json": ["curl-post"],
  "curl-authorization-header": ["curl-auth"],
  "curl-save-response": ["curl-save"],
  "curl-show-headers": ["curl-head"],
  "github-actions-common-commands": ["gha"],
  "github-actions-check-status": ["gh-runs"],
  "github-actions-create-release": ["gh-release"],
  "latex-figure-template": ["fig"],
  "latex-table-template": ["tab"],
  "latex-subfigure-template": ["subfig"],
  "latex-citation-examples": ["cite"],
  "latex-label-ref-examples": ["ref"],
  "extension-npm-run-build": ["ext-build"],
  "extension-open-brave-extensions": ["brave-ext"],
  "extension-reload-reminder": ["reload-ext"],
  "extension-package-dist-zip": ["zip-ext"]
};

export const seedSnippets: Snippet[] = [
  seed(
    "git-status",
    "Git status",
    "git status --short",
    "Git",
    ["git", "status", "changes"],
    "Show a compact summary of changed files."
  ),
  seed(
    "git-log-compact",
    "Git log compact",
    "git log --oneline --decorate --graph --all -n 20",
    "Git",
    ["git", "history", "log"],
    "View recent commit history as a compact graph."
  ),
  seed(
    "git-create-switch-branch",
    "Create and switch branch",
    "git switch -c feature/my-change",
    "Git",
    ["git", "branch", "workflow"],
    "Create a new local branch and switch to it."
  ),
  seed(
    "git-feature-branch-placeholder",
    "Create feature branch from ticket",
    "git checkout -b feature/{{ticket}}-{{description}}",
    "Git",
    ["git", "branch", "placeholder"],
    "Create a feature branch using ticket and description placeholders."
  ),
  seed(
    "git-undo-last-commit-keep-changes",
    "Undo last local commit keeping changes",
    "git reset --soft HEAD~1",
    "Git",
    ["git", "commit", "undo"],
    "Move the last local commit back into staged changes."
  ),
  seed(
    "git-discard-file-changes",
    "Discard local file changes",
    "git restore path/to/file",
    "Git",
    ["git", "restore", "file"],
    "Discard local edits for one specific file."
  ),
  seed(
    "git-stash-changes",
    "Stash changes",
    "git stash push -m \"work in progress\"",
    "Git",
    ["git", "stash", "wip"],
    "Temporarily save local changes with a message."
  ),
  seed(
    "git-apply-latest-stash",
    "Apply latest stash",
    "git stash apply stash@{0}",
    "Git",
    ["git", "stash", "apply"],
    "Apply the most recent stash without dropping it."
  ),
  seed(
    "git-delete-local-branch",
    "Delete local branch",
    "git branch -d feature/my-change",
    "Git",
    ["git", "branch", "cleanup"],
    "Delete a local branch after it has been merged."
  ),
  seed(
    "git-prune-remote-branches",
    "Prune deleted remote branches",
    "git fetch --prune",
    "Git",
    ["git", "remote", "cleanup"],
    "Remove stale remote-tracking branches."
  ),

  seed(
    "npm-install",
    "npm install",
    "npm install",
    "npm / Node",
    ["npm", "node", "dependencies"],
    "Install dependencies from package.json."
  ),
  seed(
    "npm-ci",
    "npm ci",
    "npm ci",
    "npm / Node",
    ["npm", "ci", "dependencies"],
    "Install dependencies exactly from package-lock.json."
  ),
  seed(
    "npm-run-build",
    "npm run build",
    "npm run build",
    "npm / Node",
    ["npm", "build", "script"],
    "Run the project's configured build script."
  ),
  seed(
    "npm-clean-install",
    "Clean install",
    "rm -rf node_modules package-lock.json\nnpm install",
    "npm / Node",
    ["npm", "clean", "dependencies"],
    "Remove installed packages and lockfile, then reinstall."
  ),
  seed(
    "npm-check-outdated",
    "Check outdated packages",
    "npm outdated",
    "npm / Node",
    ["npm", "outdated", "packages"],
    "List installed packages with newer available versions."
  ),
  seed(
    "npm-version-bump",
    "Update package version",
    "npm version patch\nnpm version minor\nnpm version major",
    "npm / Node",
    ["npm", "version", "release"],
    "Bump package version using patch, minor or major."
  ),

  seed(
    "angular-serve",
    "ng serve",
    "ng serve",
    "Angular",
    ["angular", "serve", "dev"],
    "Start the Angular development server."
  ),
  seed(
    "angular-build-production",
    "ng build production",
    "ng build --configuration production",
    "Angular",
    ["angular", "build", "production"],
    "Build an Angular app using the production configuration."
  ),
  seed(
    "angular-clear-cache",
    "Clear Angular cache",
    "ng cache clean",
    "Angular",
    ["angular", "cache", "clean"],
    "Clear Angular CLI cache data."
  ),
  seed(
    "angular-run-lint",
    "Run lint",
    "ng lint",
    "Angular",
    ["angular", "lint", "quality"],
    "Run the Angular lint target."
  ),
  seed(
    "angular-generate-component",
    "Generate component",
    "ng generate component feature/example",
    "Angular",
    ["angular", "generate", "component"],
    "Generate a new Angular component."
  ),
  seed(
    "angular-generate-service",
    "Generate service",
    "ng generate service core/example",
    "Angular",
    ["angular", "generate", "service"],
    "Generate a new Angular service."
  ),

  seed(
    "maven-clean-install",
    "mvn clean install",
    "mvn clean install",
    "Java / Maven",
    ["java", "maven", "build"],
    "Clean, compile, test and install the project locally."
  ),
  seed(
    "maven-package-skip-tests",
    "Package skipping tests",
    "mvn clean package -DskipTests",
    "Java / Maven",
    ["java", "maven", "package"],
    "Build a package while skipping test execution."
  ),
  seed(
    "maven-run-tests",
    "Run tests",
    "mvn test",
    "Java / Maven",
    ["java", "maven", "test"],
    "Run Maven tests."
  ),
  seed(
    "maven-dependency-tree",
    "Dependency tree",
    "mvn dependency:tree",
    "Java / Maven",
    ["java", "maven", "dependencies"],
    "Print the resolved Maven dependency tree."
  ),
  seed(
    "maven-spring-boot-run",
    "Spring Boot run with Maven",
    "mvn spring-boot:run",
    "Java / Maven",
    ["java", "maven", "spring-boot"],
    "Run a Spring Boot application through Maven."
  ),
  seed(
    "maven-spring-profile-placeholder",
    "Spring Boot run with profile",
    "mvn spring-boot:run -Dspring-boot.run.profiles={{profile}}",
    "Java / Maven",
    ["java", "maven", "spring-boot", "placeholder"],
    "Run a Spring Boot app with a profile placeholder."
  ),
  seed(
    "maven-build-profile",
    "Build with specific profile",
    "mvn clean package -Pdev",
    "Java / Maven",
    ["java", "maven", "profile"],
    "Build using a named Maven profile."
  ),

  seed(
    "docker-ps",
    "docker ps",
    "docker ps",
    "Docker",
    ["docker", "containers", "status"],
    "List running Docker containers."
  ),
  seed(
    "docker-ps-all",
    "docker ps all",
    "docker ps -a",
    "Docker",
    ["docker", "containers", "all"],
    "List all Docker containers, including stopped ones."
  ),
  seed(
    "docker-compose-up",
    "docker compose up",
    "docker compose up -d",
    "Docker",
    ["docker", "compose", "start"],
    "Start Docker Compose services in the background."
  ),
  seed(
    "docker-compose-down",
    "docker compose down",
    "docker compose down",
    "Docker",
    ["docker", "compose", "stop"],
    "Stop and remove Docker Compose containers and networks."
  ),
  seed(
    "docker-compose-logs-follow",
    "docker compose logs follow",
    "docker compose logs -f",
    "Docker",
    ["docker", "compose", "logs"],
    "Follow logs from Docker Compose services."
  ),
  seed(
    "docker-compose-rebuild",
    "Rebuild containers",
    "docker compose up -d --build",
    "Docker",
    ["docker", "compose", "rebuild"],
    "Rebuild images and restart Docker Compose services."
  ),
  seed(
    "docker-system-prune-safe",
    "Remove unused Docker data safely",
    "docker system prune",
    "Docker",
    ["docker", "cleanup", "prune"],
    "Interactively remove unused containers, networks and images."
  ),

  seed(
    "bash-list-files",
    "List files",
    "ls -la",
    "Linux / Bash",
    ["bash", "files", "list"],
    "List files with details, including hidden files."
  ),
  seed(
    "bash-find-text-recursively",
    "Find text recursively",
    "grep -R \"search text\" .",
    "Linux / Bash",
    ["bash", "search", "grep"],
    "Find matching text recursively from the current folder."
  ),
  seed(
    "bash-find-files-by-name",
    "Find files by name",
    "find . -name \"*.ts\"",
    "Linux / Bash",
    ["bash", "find", "files"],
    "Find files by name or pattern."
  ),
  seed(
    "bash-check-port-usage",
    "Check port usage",
    "lsof -i :3000",
    "Linux / Bash",
    ["bash", "port", "network"],
    "Show processes using a specific port."
  ),
  seed(
    "bash-kill-process",
    "Kill process by PID",
    "kill 12345",
    "Linux / Bash",
    ["bash", "process", "kill"],
    "Terminate a process by its process ID."
  ),
  seed(
    "bash-show-disk-usage",
    "Show disk usage",
    "df -h",
    "Linux / Bash",
    ["bash", "disk", "usage"],
    "Show filesystem disk usage in human-readable units."
  ),
  seed(
    "bash-show-folder-size",
    "Show folder size",
    "du -sh .",
    "Linux / Bash",
    ["bash", "folder", "size"],
    "Show the total size of the current folder."
  ),

  seed(
    "powershell-check-port-usage",
    "Check port usage",
    "Get-NetTCPConnection -LocalPort 3000",
    "Windows / PowerShell",
    ["powershell", "port", "network"],
    "Show TCP connections using a specific local port."
  ),
  seed(
    "windows-netstat-port-placeholder",
    "Find process by port",
    "netstat -ano | findstr :{{port}}",
    "Windows / PowerShell",
    ["windows", "powershell", "port", "placeholder"],
    "Find process IDs using a port placeholder."
  ),
  seed(
    "powershell-kill-process",
    "Kill process by PID",
    "Stop-Process -Id 12345",
    "Windows / PowerShell",
    ["powershell", "process", "kill"],
    "Terminate a process by its process ID."
  ),
  seed(
    "powershell-list-env-vars",
    "List environment variables",
    "Get-ChildItem Env:",
    "Windows / PowerShell",
    ["powershell", "environment", "variables"],
    "List environment variables for the current session."
  ),
  seed(
    "powershell-current-path",
    "Show current path",
    "Get-Location",
    "Windows / PowerShell",
    ["powershell", "path", "location"],
    "Print the current working directory."
  ),
  seed(
    "powershell-test-network",
    "Test network connection",
    "Test-NetConnection example.com -Port 443",
    "Windows / PowerShell",
    ["powershell", "network", "test"],
    "Test connectivity to a host and port."
  ),

  seed(
    "curl-get-request",
    "GET request",
    "curl https://example.com/api/items",
    "HTTP / curl",
    ["curl", "http", "get"],
    "Send a basic GET request."
  ),
  seed(
    "curl-get-url-placeholder",
    "GET request with URL placeholder",
    "curl -X GET \"{{url}}\"",
    "HTTP / curl",
    ["curl", "http", "get", "placeholder"],
    "Send a GET request using a URL placeholder."
  ),
  seed(
    "curl-post-json",
    "POST JSON request",
    "curl -X POST https://example.com/api/items \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"name\":\"example\"}'",
    "HTTP / curl",
    ["curl", "http", "post", "json"],
    "Send a JSON payload with a POST request."
  ),
  seed(
    "curl-authorization-header",
    "Request with Authorization header",
    "curl https://example.com/api/items \\\n  -H \"Authorization: Bearer <AUTH_VALUE>\"",
    "HTTP / curl",
    ["curl", "http", "authorization"],
    "Send a request with an authorization header placeholder."
  ),
  seed(
    "curl-save-response",
    "Save response to file",
    "curl https://example.com/api/items -o response.json",
    "HTTP / curl",
    ["curl", "http", "download"],
    "Save the response body to a local file."
  ),
  seed(
    "curl-show-headers",
    "Show response headers",
    "curl -I https://example.com",
    "HTTP / curl",
    ["curl", "http", "headers"],
    "Fetch and display response headers."
  ),

  seed(
    "github-actions-common-commands",
    "Common workflow commands",
    "gh workflow list\ngh workflow view workflow.yml\ngh workflow run workflow.yml",
    "GitHub Actions",
    ["github", "actions", "workflow"],
    "List, inspect and run GitHub Actions workflows with the gh CLI."
  ),
  seed(
    "github-actions-check-status",
    "Check workflow status",
    "gh run list --limit 10",
    "GitHub Actions",
    ["github", "actions", "status"],
    "Show recent GitHub Actions workflow runs."
  ),
  seed(
    "github-actions-create-release",
    "Create release with gh CLI",
    "gh release create v1.0.0 --title \"v1.0.0\" --notes \"Release notes\"",
    "GitHub Actions",
    ["github", "release", "cli"],
    "Create a GitHub release using the gh CLI."
  ),

  seed(
    "latex-figure-template",
    "Figure template",
    "\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=0.8\\textwidth]{figures/example.png}\n  \\caption{Example figure caption.}\n  \\label{fig:example}\n\\end{figure}",
    "LaTeX",
    ["latex", "figure", "template"],
    "Insert a basic LaTeX figure with caption and label."
  ),
  seed(
    "latex-table-template",
    "Table template",
    "\\begin{table}[htbp]\n  \\centering\n  \\begin{tabular}{lll}\n    \\hline\n    Column A & Column B & Column C \\\\\n    \\hline\n    Value A & Value B & Value C \\\\\n    \\hline\n  \\end{tabular}\n  \\caption{Example table caption.}\n  \\label{tab:example}\n\\end{table}",
    "LaTeX",
    ["latex", "table", "template"],
    "Insert a simple LaTeX table with caption and label."
  ),
  seed(
    "latex-subfigure-template",
    "Subfigure template",
    "\\begin{figure}[htbp]\n  \\centering\n  \\begin{subfigure}{0.48\\textwidth}\n    \\includegraphics[width=\\linewidth]{figures/example-a.png}\n    \\caption{First panel.}\n    \\label{fig:example-a}\n  \\end{subfigure}\n  \\hfill\n  \\begin{subfigure}{0.48\\textwidth}\n    \\includegraphics[width=\\linewidth]{figures/example-b.png}\n    \\caption{Second panel.}\n    \\label{fig:example-b}\n  \\end{subfigure}\n  \\caption{Example subfigures.}\n  \\label{fig:example-subfigures}\n\\end{figure}",
    "LaTeX",
    ["latex", "subfigure", "template"],
    "Insert a two-panel LaTeX subfigure template."
  ),
  seed(
    "latex-citation-examples",
    "Citation examples",
    "As shown by \\cite{example2026}, ...\nSeveral studies support this result \\parencite{example2026,another2026}.\n\\bibliography{references}",
    "LaTeX",
    ["latex", "citation", "bibliography"],
    "Copy common LaTeX citation patterns."
  ),
  seed(
    "latex-label-ref-examples",
    "Label and ref examples",
    "\\label{sec:method}\nSee Section~\\ref{sec:method}.\nSee Figure~\\ref{fig:example} and Table~\\ref{tab:example}.",
    "LaTeX",
    ["latex", "label", "reference"],
    "Copy common label and reference patterns."
  ),

  seed(
    "extension-npm-run-build",
    "npm run build",
    "npm run build",
    "Browser extension development",
    ["extension", "build", "npm"],
    "Build extension source files before loading the unpacked extension."
  ),
  seed(
    "extension-open-brave-extensions",
    "Open Brave extensions page",
    "brave://extensions/",
    "Browser extension development",
    ["extension", "brave", "chromium"],
    "Open Brave's extensions management page."
  ),
  seed(
    "extension-reload-reminder",
    "Reload extension manually",
    "Open chrome://extensions or brave://extensions, enable Developer mode, then click Reload on the unpacked extension.",
    "Browser extension development",
    ["extension", "reload", "manual"],
    "Reminder for refreshing an unpacked extension after rebuilding."
  ),
  seed(
    "extension-package-dist-zip",
    "Package dist as zip",
    "Compress-Archive -Path dist\\* -DestinationPath dev-command-clipboard.zip -Force",
    "Browser extension development",
    ["extension", "package", "zip"],
    "Create a zip archive from the built dist folder."
  )
];
