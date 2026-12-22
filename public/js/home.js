import { $, header, loadEvent } from "./common.js";
import "./runway.js";
header("home");
loadEvent("demo").then((d) => $("runway-section").show(d)).catch(() => { /* the page still works without the sample */ });
$(".have").onsubmit = (e) => {
  e.preventDefault();
  const v = $("#link").value.trim(), code = /\/e\/([a-z0-9]+)/i.exec(v)?.[1] || (/^[a-z0-9]{4,16}$/i.test(v) ? v : ""), err = $("#link-err");
  if (code) { location.href = `/e/${code.toLowerCase()}/join`; return; }
  err.textContent = v ? "That doesn't look like a StyleCircle link. Please copy it again." : "Please paste your link first."; err.hidden = false; $("#link").setAttribute("aria-invalid", "true"); $("#link").focus();
};
$("#link").oninput = () => { $("#link-err").hidden = true; $("#link").removeAttribute("aria-invalid"); };
