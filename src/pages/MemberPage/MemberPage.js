const members = [
  { id: 1, name: "홍길동", email: "hong@test.com", joined: "2024-05-12", status: "활성" },
  { id: 2, name: "김영희", email: "kim@test.com", joined: "2024-05-20", status: "휴면" },
  { id: 3, name: "이철수", email: "lee@test.com", joined: "2024-05-25", status: "활성" },
  { id: 4, name: "박민수", email: "park@test.com", joined: "2024-06-01", status: "활성" },
  { id: 5, name: "최지우", email: "choi@test.com", joined: "2024-06-10", status: "정지" },
  { id: 6, name: "유승민", email: "yoo@test.com", joined: "2024-06-15", status: "활성" },
  { id: 7, name: "정지원", email: "jung@test.com", joined: "2024-06-20", status: "활성" },
  { id: 8, name: "한소라", email: "han@test.com", joined: "2024-06-22", status: "휴면" },
  { id: 9, name: "송다은", email: "song@test.com", joined: "2024-06-25", status: "활성" },
  { id: 10, name: "권민재", email: "kwon@test.com", joined: "2024-07-01", status: "활성" },
];

// 한 페이지에 보여줄 행 수
const rowsPerPage = 5;
let currentPage = 1;

// 테이블 렌더링 함수
function renderTable(page = 1) {
  const tbody = document.getElementById("member-list");
  tbody.innerHTML = "";

  const start = (page - 1) * rowsPerPage;
  const end = start + rowsPerPage;
  const paginatedData = members.slice(start, end);

  paginatedData.forEach(member => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${member.id}</td>
      <td class="title-cell">${member.name}</td>
      <td>${member.email}</td>
      <td>${member.joined}</td>
      <td>${member.status}</td>
    `;
    tbody.appendChild(tr);
  });
}

// 페이지네이션 렌더링 함수
function renderPagination() {
  const pagination = document.getElementById("pagination");
  pagination.innerHTML = "";

  const totalPages = Math.ceil(members.length / rowsPerPage);

  for (let i = 1; i <= totalPages; i++) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.classList.add("page-btn");
    if (i === currentPage) btn.classList.add("active");
    btn.innerText = i;

    btn.addEventListener("click", () => {
      currentPage = i;
      renderTable(currentPage);
      renderPagination();
    });

    li.appendChild(btn);
    pagination.appendChild(li);
  }
}

// 실행 준비가 되면 실행
document.addEventListener("DOMContentLoaded", () => {
  renderTable(currentPage);
  renderPagination();
});