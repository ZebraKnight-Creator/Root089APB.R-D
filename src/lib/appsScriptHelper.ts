import { FormSchema } from '../types';

export const MANIFEST_TEMPLATE = {
  timeZone: "Africa/Johannesburg",
  exceptionLogging: "STACKDRIVER",
  runtimeVersion: "V8",
  webapp: {
    executeAs: "USER_DEPLOYING",
    access: "ANYONE"
  }
};

export const TypeLinkMediumwareHook = {
  generateDeploymentPackage(sheetId: string) {
    return {
      files: [
        { name: 'appsscript.json', content: JSON.stringify(MANIFEST_TEMPLATE, null, 2) },
        { 
          name: 'Code.gs', 
          content: `/**
 * Automated Google Sheets Database Target Configuration
 * ID: ${sheetId}
 */` 
         }
      ]
    };
  }
};

export function generateCodeGSSource(schema: FormSchema): string {
  const fields = schema.fields.map(f => f.id);
  const fieldNamesStr = JSON.stringify(fields);

  return `/**
 * MiAi / MiLifeOS - Type.link Dynamic Compiler Hook
 * Target: Automate Google Apps Script ledger generation from text intent
 */

function doGet(e) { 
  var ref = (e && e.parameter && e.parameter.ref) ? e.parameter.ref : "ORIGIN_NODE";
  var t = HtmlService.createTemplateFromFile('Index'); t.referrerToken = ref;
  return t.evaluate()
    .setTitle('${schema.title}')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Registers a new sovereign node submission into the Google Sheets ledger.
 */
function registerSovereignNode(formData) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getActiveSheet();
    
    // Check if we need to initialize headers
    if (sheet.getLastRow() === 0) {
      var headers = ["Timestamp", "Lineage Anchor (Referrer)"];
      var fieldIds = ${fieldNamesStr};
      headers = headers.concat(fieldIds);
      sheet.appendRow(headers);
      
      // Style headers
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setFontWeight("bold");
      headerRange.setBackground("#8b5cf6");
      headerRange.setFontColor("#ffffff");
    }
    
    // Build row data
    var rowData = [
      new Date().toISOString(),
      formData.referrerToken || "DIRECT"
    ];
    
    var fieldIds = ${fieldNamesStr};
    fieldIds.forEach(function(fid) {
      rowData.push(formData[fid] !== undefined ? formData[fid] : "");
    });
    
    sheet.appendRow(rowData);

    // Dynamic self-referral link logic
    var cleanNodeHash = "node_" + Math.random().toString(36).substring(2, 8);
    if (formData.fullName) {
      cleanNodeHash = formData.fullName.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + Math.random().toString(36).substring(2, 6);
    } else if (formData.fullName_identity) {
      cleanNodeHash = formData.fullName_identity.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + Math.random().toString(36).substring(2, 6);
    }

    var webAppUrl = "https://script.google.com/macros/s/xyz/exec";
    try {
      webAppUrl = ScriptApp.getService().getUrl();
    } catch (err) {
      // Standalone execution context fallback
    }
    var personalizedReferralLink = webAppUrl + "?ref=" + cleanNodeHash;

    return { 
      status: "success", 
      message: "Response successfully synchronized with decentralized Google Sheets ledger.",
      nodeHash: cleanNodeHash,
      shareLink: personalizedReferralLink 
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}
`;
}

export function generateIndexHTMLSource(schema: FormSchema): string {
  const theme = schema.theme;
  const primaryColor = theme.primaryColor || '#8b5cf6';
  const radiusMap = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-xl',
    full: 'rounded-full'
  };
  const inputRadius = radiusMap[theme.borderRadius] || 'rounded-xl';

  // Backing theme styling
  let bgStyles = 'background-color: #09090b; color: #ffffff;';
  let containerStyles = 'background-color: rgba(24, 24, 27, 0.4); border-color: rgba(255, 255, 255, 0.1); backdrop-filter: blur(12px);';
  
  if (theme.background === 'brutal') {
    bgStyles = 'background-color: #ffffff; color: #000000; font-family: monospace;';
    containerStyles = 'background-color: #ffffff; border: 4px solid #000000; box-shadow: 8px 8px 0px #000000;';
  } else if (theme.background === 'organic') {
    bgStyles = 'background-color: #052e16; color: #f0fdf4;';
    containerStyles = 'background-color: rgba(20, 83, 45, 0.5); border-color: rgba(34, 197, 94, 0.2); backdrop-filter: blur(8px);';
  } else if (theme.background === 'technical') {
    bgStyles = 'background-color: #020617; color: #e2e8f0; font-family: monospace;';
    containerStyles = 'background-color: rgba(15, 23, 42, 0.8); border-color: rgba(51, 65, 85, 0.4);';
  }

  const fieldsHTML = schema.fields.map(field => {
    let inputHTML = '';
    const nameAttribute = field.id;
    const requiredAttr = field.required ? 'required' : '';

    if (field.type === 'select') {
      const optionsHTML = (field.options || []).map(opt => 
        `<option class="bg-zinc-950 text-white" value="${opt.value}">${opt.label}</option>`
      ).join('\n          ');
      inputHTML = `
        <select id="${field.id}" name="${nameAttribute}" ${requiredAttr} class="w-full bg-zinc-900/50 border border-white/10 text-white p-3 ${inputRadius} outline-none focus:border-[${primaryColor}] transition-all mt-1">
          ${optionsHTML}
        </select>`;
    } else if (field.type === 'radio') {
      inputHTML = (field.options || []).map(opt => `
        <label class="flex items-center gap-2 cursor-pointer py-1 text-zinc-300">
          <input type="radio" name="${nameAttribute}" value="${opt.value}" ${requiredAttr} class="accent-[${primaryColor}]">
          <span>${opt.label}</span>
        </label>`).join('\n        ');
    } else if (field.type === 'switch') {
      inputHTML = `
        <label class="flex items-center gap-3 cursor-pointer py-2">
          <div class="relative">
            <input type="checkbox" name="${nameAttribute}" value="true" class="sr-only peer">
            <div class="w-10 h-6 bg-zinc-850 rounded-full peer peer-focus:ring-2 peer-focus:ring-[${primaryColor}] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[${primaryColor}]"></div>
          </div>
          <span class="text-zinc-300">${field.description || '(Enable option)'}</span>
        </label>`;
    } else if (field.type === 'slider') {
      inputHTML = `
        <input type="range" id="${field.id}" name="${nameAttribute}" min="${field.min || 0}" max="${field.max || 100}" step="${field.step || 1}" value="${field.defaultValue || 50}" class="w-full accent-[${primaryColor}]" oninput="this.nextElementSibling.innerText = this.value">
        <span class="text-xs font-mono text-zinc-500 mt-1 block">${field.defaultValue || 50}</span>`;
    } else if (field.type === 'rating') {
      inputHTML = `
        <div class="flex gap-1.5 py-1">
          ${[1,2,3,4,5].map(star => `
            <label class="cursor-pointer text-zinc-700 hover:text-yellow-400 transition-colors">
              <input type="radio" name="${nameAttribute}" value="${star}" class="hidden" onclick="highlightStars(this)">
              <svg class="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
            </label>
          `).join('')}
        </div>`;
    } else if (field.type === 'textarea') {
      inputHTML = `
        <textarea id="${field.id}" name="${nameAttribute}" placeholder="${field.placeholder || ''}" ${requiredAttr} rows="3" class="w-full bg-zinc-900/50 border border-white/10 text-white p-3 ${inputRadius} placeholder-zinc-600 outline-none focus:border-[${primaryColor}] transition-all mt-1"></textarea>`;
    } else {
      const isEmail = field.type === 'email';
      const isNumber = field.type === 'number';
      const isDate = field.type === 'date';
      const isTel = (field.type as any) === 'tel';
      const inputType = isEmail ? 'email' : isNumber ? 'number' : isDate ? 'date' : isTel ? 'tel' : 'text';
      inputHTML = `
        <input type="${inputType}" id="${field.id}" name="${nameAttribute}" placeholder="${field.placeholder || ''}" ${requiredAttr} class="w-full bg-zinc-900/50 border border-white/10 text-white p-3 ${inputRadius} placeholder-zinc-600 outline-none focus:border-[${primaryColor}] transition-all mt-1">`;
    }

    return `
      <!-- field: ${field.id} -->
      <div class="flex flex-col gap-1">
        <label for="${field.id}" class="text-xs font-semibold text-zinc-400 font-mono uppercase tracking-wider">${field.label}${field.required ? ' <span class="text-red-500">*</span>' : ''}</label>
        ${inputHTML}
      </div>`;
  }).join('\n      ');

  return `<!DOCTYPE html>
<html>
  <head>
    <base target="_top">
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      body {
        ${bgStyles}
        background-image: 
          radial-gradient(circle at 50% 120px, rgba(139, 92, 246, 0.08), transparent 300px),
          linear-gradient(to right, rgba(255,255,255,0.01) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(255,255,255,0.01) 1px, transparent 1px);
        background-size: 100% 100%, 40px 40px, 40px 40px;
        background-attachment: fixed;
      }
      .brutal-theme {
        box-shadow: 6px 6px 0px #000000;
        border: 4px solid #000000;
      }
    </style>
  </head>
  <body class="min-h-screen py-10 px-4 flex flex-col justify-center items-center">
    
    <div class="w-full max-w-xl p-8 rounded-3xl border ${theme.background === 'brutal' ? 'brutal-theme bg-white text-black' : 'backdrop-blur-xl'}" style="${theme.background === 'brutal' ? '' : containerStyles}">
      <div class="flex items-center gap-3.5 mb-6">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/20 text-white shrink-0 font-bold font-mono">
          🗲
        </div>
        <div>
          <h2 class="text-lg font-bold tracking-tight">${schema.title}</h2>
          <p class="text-[11px] text-zinc-400 mt-0.5 leading-tight">${schema.description || ''}</p>
        </div>
      </div>

      <div id="status-display" class="mb-4 hidden p-3 text-xs rounded-xl border"></div>

      <form id="sovereign-node-form" onsubmit="submitForm(event)" class="space-y-5">
        <!-- Lineage Anchor Token injected dynamically by apps script -->
        <input type="hidden" id="referrerToken" name="referrerToken" value="<?= referrerToken ?>" />

        ${fieldsHTML}

        <button type="submit" id="submit-btn" class="w-full py-3.5 font-bold uppercase tracking-wider text-xs transition-all active:scale-[0.98] ${inputRadius} flex items-center justify-center gap-2 mt-2" style="background-color: ${primaryColor}; color: ${theme.background === 'brutal' ? '#000000' : '#ffffff'};">
          <span id="btn-text">${schema.submitButtonText || 'Transmit Entry'}</span>
          <svg id="loading-spinner" class="animate-spin -ml-1 mr-3 h-4 w-4 text-white hidden" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </button>
      </form>
    </div>

    <div class="mt-8 text-[10px] text-zinc-600 font-mono uppercase tracking-wider flex items-center gap-1.5 opacity-70">
      ⚡ TYPE.LINK SOVEREIGN MEDIUMWARE GATEWAY · REF: <?= referrerToken ?>
    </div>

    <script>
      function highlightStars(input) {
        var labels = input.closest('.flex').querySelectorAll('label');
        var clickedIdx = Array.from(labels).indexOf(input.parentElement);
        labels.forEach((label, idx) => {
          if (idx <= clickedIdx) {
            label.style.color = '#fbbf24'; // Star hover-active color
          } else {
            label.style.color = '#3f3f46'; // Reset color
          }
        });
      }

      function submitForm(event) {
        event.preventDefault();
        
        var form = document.getElementById('sovereign-node-form');
        var submitBtn = document.getElementById('submit-btn');
        var btnText = document.getElementById('btn-text');
        var spinner = document.getElementById('loading-spinner');
        var statusDisplay = document.getElementById('status-display');
        
        // Show spinner & disable button
        submitBtn.disabled = true;
        btnText.innerText = "Transmitting to consensus...";
        spinner.classList.remove('hidden');
        statusDisplay.classList.add('hidden');

        // Extract form data
        var rawFormData = new FormData(form);
        var formData = {};
        rawFormData.forEach((value, key) => {
          formData[key] = value;
        });

        // Run google script registerSovereignNode
        if (typeof google !== 'undefined' && google.script && google.script.run) {
          google.script.run
            .withSuccessHandler(function(res) {
              submitBtn.disabled = false;
              spinner.classList.add('hidden');
              btnText.innerText = "${schema.submitButtonText || 'Transmit Entry'}";

              if (res.status === 'success') {
                var shareSection = '';
                if (res.shareLink) {
                  shareSection = '<div class="mt-3.5 p-3 rounded-xl bg-zinc-950/85 border border-white/5 font-mono text-left">' +
                                   '<p class="text-[9px] text-zinc-500 uppercase tracking-wider">YOUR RETRIEVED REFERRAL LINK</p>' +
                                   '<div class="flex items-center justify-between gap-1.5 mt-1.5">' +
                                     '<input type="text" readOnly value="' + res.shareLink + '" class="bg-black/45 border border-white/5 text-[11px] text-purple-300 p-2 rounded w-full outline-none focus:ring-1 focus:ring-purple-500 select-all" id="ref-link-field" />' +
                                     '<button type="button" onclick="copyRefLink()" class="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded text-[10px] uppercase shrink-0">Copy</button>' +
                                   '</div>' +
                                 '</div>';
                }

                statusDisplay.innerHTML = '<p class="font-bold">' + (res.message || "${schema.successMessage || 'Form response saved successfully.'}") + '</p>' + shareSection;
                statusDisplay.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
                statusDisplay.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                statusDisplay.style.color = '#34d399';
                statusDisplay.classList.remove('hidden');
                form.reset();
              } else {
                statusDisplay.innerText = "Deployment ledger issue: " + res.message;
                statusDisplay.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                statusDisplay.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                statusDisplay.style.color = '#f87171';
                statusDisplay.classList.remove('hidden');
              }
            })
            .withFailureHandler(function(err) {
              submitBtn.disabled = false;
              spinner.classList.add('hidden');
              btnText.innerText = "${schema.submitButtonText || 'Transmit Entry'}";

              statusDisplay.innerText = "Handshake failed: " + err.message;
              statusDisplay.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
              statusDisplay.style.borderColor = 'rgba(239, 68, 68, 0.3)';
              statusDisplay.style.color = '#f87171';
              statusDisplay.classList.remove('hidden');
            }).registerSovereignNode(formData);
        } else {
          // Simulator Fallback or direct local execution
          setTimeout(function() {
            submitBtn.disabled = false;
            spinner.classList.add('hidden');
            btnText.innerText = "${schema.submitButtonText || 'Transmit Entry'}";
            
            // Build emulated shareLink
            var cleanNodeHash = "node_" + Math.random().toString(36).substring(2, 8);
            if (formData.fullName) {
              cleanNodeHash = formData.fullName.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + Math.random().toString(36).substring(2, 6);
            } else if (formData.fullName_identity) {
              cleanNodeHash = formData.fullName_identity.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + Math.random().toString(36).substring(2, 6);
            }
            var emulatedUrl = "https://script.google.com/macros/s/AKfycbx_EMULATED/exec?ref=" + cleanNodeHash;

            var shareSection = '<div class="mt-3.5 p-3 rounded-xl bg-zinc-950/85 border border-white/5 font-mono text-left">' +
                                 '<p class="text-[9px] text-zinc-500 uppercase tracking-wider font-semibold text-zinc-400">YOUR RETRIEVED REFERRAL LINK (SIMULATED)</p>' +
                                 '<div class="flex items-center justify-between gap-1.5 mt-1.5">' +
                                   '<input type="text" readOnly value="' + emulatedUrl + '" class="bg-black/45 border border-white/5 text-[11px] text-amber-400 p-2 rounded w-full outline-none select-all" id="ref-link-field" />' +
                                   '<button type="button" onclick="copyRefLink()" class="px-3 py-2 bg-amber-600 hover:bg-amber-500 text-black font-extrabold rounded text-[10px] uppercase shrink-0">Copy</button>' +
                                 '</div>' +
                               '</div>';

            statusDisplay.innerHTML = '<p class="font-bold">Simulation Success! (No production Google Apps Script API detected in standalone context).</p>' + shareSection;
            statusDisplay.style.backgroundColor = 'rgba(217, 119, 6, 0.1)';
            statusDisplay.style.borderColor = 'rgba(217, 119, 6, 0.3)';
            statusDisplay.style.color = '#fbbf24';
            statusDisplay.classList.remove('hidden');
            form.reset();
          }, 1000);
        }
      }

      function copyRefLink() {
        var copyText = document.getElementById("ref-link-field");
        if (copyText) {
          copyText.select();
          copyText.setSelectionRange(0, 99999);
          navigator.clipboard.writeText(copyText.value);
          
          // Show elegant inline button text change
          var btn = event ? event.target : null;
          if (btn && btn.tagName === 'BUTTON') {
            var orig = btn.innerText;
            btn.innerText = 'COPIED!';
            setTimeout(function() { btn.innerText = orig; }, 1500);
          }
        }
      }
    </script>
  </body>
</html>`;
}
