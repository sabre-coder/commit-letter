// SPDX-License-Identifier: MIT
export default `
:host{display:block;container-type:inline-size;min-width:0;color-scheme:light;font:15px/1.48 system-ui,-apple-system,sans-serif;--navy:#142f46;--paper:#fffefa;--muted:#4a6072;--edge:#cbd3d9;--deep:#194568;--green:#145948;--rust:#954523;background:#f6f7f6;color:var(--navy)}
*,*:before,*:after{box-sizing:border-box}
button,input,textarea,select{font:inherit;color:inherit;max-width:100%;min-width:0}
button{cursor:pointer;background:#fff;border:1px solid #b1bdc5;font-size:14px;font-weight:620;line-height:1.4;padding:9px 13px;border-radius:7px}
button:hover:not(:disabled){background:#eaf0f4}
button:disabled{opacity:.5;cursor:default}
button.primary{background:var(--navy);color:#fff;border-color:var(--navy)}
button.primary:hover:not(:disabled){background:#275375}
button.light{border:0;padding:5px;color:var(--deep);text-decoration:underline;text-underline-offset:3px;background:none}
button.remove{padding:4px;min-height:32px}
button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid var(--rust);outline-offset:3px}
input[type=text],textarea,select{display:block;width:100%;background:white;border:1px solid #a4b2bd;border-radius:6px;padding:9px 11px;font-weight:400;font-size:15px}
textarea{resize:vertical;min-height:52px;line-height:1.45;max-height:22rem}
@supports (field-sizing:content){textarea:not(#titles):not(#fallback){field-sizing:content}}
@supports not (field-sizing:content){#summary{min-height:106px}#next{min-height:82px}}
input::placeholder,textarea::placeholder{color:#647684}
input[type=checkbox]{width:19px;height:19px;margin:0;flex-shrink:0;accent-color:var(--green)}
label,legend{display:block;font-weight:625;font-size:14px}
label>input[type=text],label>textarea{margin-top:6px}
legend{padding:0}
fieldset{border:0;min-width:0;margin:0;padding:0}
[hidden]{display:none!important}
p,h1,h2,h3,h4,ul{margin:0}
.wrap{max-width:1290px;margin:auto;padding:0 clamp(15px,3.6cqi,50px) 30px}
.bar,.line,.actions,.identity,.tagline,.check,.rowhead,.bottom{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.bar,.line,.tagline,.bottom{justify-content:space-between}
.bar{padding:22px 0 19px;border-bottom:1px solid var(--edge);gap:16px}
.identity{gap:12px}
.mark{width:36px;height:39px}
h1{font-family:Georgia,serif;font-size:29px;letter-spacing:-.025em;line-height:1.1;font-weight:normal}
.meta,.note,small{font-size:13px;font-weight:440;color:var(--muted)}
.eyebrow,.tag,.kicker{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.tag{background:#e2efe9;color:#125341;border-radius:4px;padding:5px 8px}
.eyebrow{color:var(--muted)}
.area{display:grid;grid-template-columns:minmax(330px,.95fr) minmax(380px,1fr);align-items:start;gap:clamp(20px,3.9cqi,65px);margin:26px 0}
.panel{min-width:0}
h2{font-size:20px;letter-spacing:-.025em;font-weight:650}
.fields{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;margin:18px 0 13px}
.heading{margin:20px 0 8px}
.check{flex-wrap:nowrap;gap:8px}
label.check{cursor:pointer}
.entry{padding:10px 12px;background:#fff;border:1px solid var(--edge);border-radius:8px;margin:8px 0}
.entry[data-active=true]{border-left:4px solid #226552;padding-left:9px}
.entry[data-active=false]{background:#f0f2f2}
.entry textarea{border-color:transparent;background:transparent;padding:5px 0 0 0;font-size:14px;min-height:30px;margin-top:3px}
.entry textarea:hover,.entry textarea:focus{border-color:#aebcc5;background:white}
.entry textarea:focus{padding-left:4px}
.rowhead select{width:135px;padding:4px 7px;font-size:13px}
.rowhead .remove{margin-left:auto;font-size:13px}
.rule{border-top:1px solid var(--edge);margin:17px 0 14px}
details{margin-top:12px}
summary{font-size:14px;font-weight:620;color:var(--deep);cursor:pointer;padding:7px 0;text-underline-offset:3px}
summary:hover{text-decoration:underline}
details p{margin:4px 0 8px}
details textarea{margin:10px 0}
.review{background:#e1e8ec;padding:clamp(14px,2.15cqi,31px);border-radius:12px;min-width:0;position:sticky;top:12px}
.tagline{margin-bottom:14px;font-size:13px;color:var(--muted)}
.sheet{background:var(--paper);padding:clamp(16px,3.15cqi,45px);box-shadow:0 2px 4px #152e4310,0 12px 28px #152e4312;min-height:330px;font-size:14px;overflow-wrap:anywhere}
.sheet .over{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;font-size:12px;font-weight:560;color:#3d5c73;border-top:3px solid var(--navy);padding-top:13px}
.sheet h3{font:normal clamp(27px,3.1cqi,44px)/1.06 Georgia,serif;letter-spacing:-.025em;margin:23px 0 12px}
.sheet h4,.kicker{letter-spacing:.1em;text-transform:uppercase;font-size:11px;font-weight:750;color:#145845}
.sheet h4{margin:19px 0 5px}
.sheet ul{padding-left:17px}
.sheet li::marker{color:#176652}
.sheet .request{margin-top:21px;padding:14px 15px;background:#ecf3ee;border-left:3px solid #176652}
.request h4{margin:0 0 4px}
.sheet .placeholder{padding:16px 0;color:var(--muted);font-style:italic}
.export{padding-top:17px;display:grid;gap:11px}
.export .actions button{flex:1 1 120px}
.warning{color:#833419;font-weight:550;font-size:14px}
.warning:empty,.status:empty{display:none}
.status{font-size:14px;color:var(--green)}
.download{background:transparent;border-color:#9daeba}
.bottom{padding:18px 0 0;border-top:1px solid var(--edge)}
.bottom p{max-width:68ch}
.confirm{background:#fff3d9;padding:14px;border:1px solid #dcb47c;border-radius:6px;margin-top:14px}
.confirm p{margin-bottom:9px}
@container(max-width:820px){
 .area{display:block;margin-top:19px}
 .review{margin-top:25px;position:static}
 .bar{padding:17px 0}
 .sheet{padding:clamp(17px,5cqi,34px)}
}
@container(max-width:490px){
 .fields{grid-template-columns:1fr}
 .area{margin-top:17px}
 .bar{gap:10px}
 .rowhead{gap:8px}
 .rowhead select{width:114px}
 .wrap{padding:0 14px 23px}
 .entry{padding:8px}
 .entry[data-active=true]{padding-left:5px}
 .rowhead label{font-size:13px}
 .review{padding:12px}
 .sheet .over{gap:8px}
 h1{font-size:26px}
}
`;
