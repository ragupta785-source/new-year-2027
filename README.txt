MIDNIGHT WISHES 2027 — NETLIFY SHARING EDITION
=============================================

पहले से नाम: Gungun और Raushan
यह एक स्वतंत्र वेबसाइट है। इसमें कोई payment या subscription बटन नहीं है।

नया क्या है?
------------
नाम, messages और 16 तक photos बदलें, फिर Generate surprise link दबाएं।
लिंक दूसरे फोन/ब्राउज़र में भी उन्हीं photos और messages के साथ खुलता है।
WhatsApp पर भेजने और अलग delete link copy करने के बटन हैं।
एक बार Netlify पर deploy करने के बाद हर नए surprise के लिए फिर से deploy
करने या HTML डाउनलोड करने की जरूरत नहीं है।

METHOD A: GitHub से Netlify पर एक बार deploy (आसान)
------------------------------------------------
1. ZIP extract करें। newyear-netlify folder खोलें।
2. GitHub में एक नया repository बनाएं और folder के भीतर की पूरी file
   structure upload करें। public/ और netlify/ folders, package.json,
   netlify.toml और बाकी files सब रखें।
3. Netlify में Add new project / Import an existing project चुनें।
4. GitHub repository connect करें और Deploy करें।
   netlify.toml से publish directory "public" और functions directory
   "netlify/functions" अपने आप set होंगे। अलग build command जरूरी नहीं।
5. Site का production URL खोलें। Personalize -> names/messages/photos ->
   sharing notice confirm -> Generate surprise link -> Send on WhatsApp।
   वही website URL सबको दें, ताकि वे अपने surprise बना सकें।

METHOD B: Windows PC के Terminal से एक बार deploy
--------------------------------------------------
1. Node.js (LTS) install करें।
2. ZIP extract करके newyear-netlify folder के भीतर Command Prompt खोलें।
3. एक-एक करके commands चलाएं:

   npm install
   npx netlify-cli login
   npx netlify-cli deploy --prod

Netlify में login करें; नया project बनाएं या अपना मौजूदा project चुनें।
Production URL मिलने के बाद Method A का step 5 करें।

IMPORTANT
---------
* केवल public/index.html को drag-and-drop करने से ऑनलाइन share काम नहीं
  करेगा। पूरे project को Git या CLI से deploy करना जरूरी है।
* Netlify Blobs में photos और messages server-side save होते हैं; किसी
  अलग Firebase account या API key की जरूरत नहीं। Netlify के plan, storage,
  compute, requests और usage limits लागू हैं; unlimited free hosting का
  दावा नहीं है। अगर usage बहुत बढ़े, Netlify dashboard पर limits देखें।
* Recipient link के पास जाने वाला कोई भी व्यक्ति उसका content देख सकता
  है। यह login/password protected gallery नहीं है। निजी फोटो permission
  लेकर ही साझा करें। Link खोलने के लिए recipient को account नहीं चाहिए।
* Surprise links 30 दिन में expire होते हैं। Daily cleanup function expired
  data हटाता है। Creator को separate delete link मिलता है; उसे अपने पास
  रखें, recipient के साथ साझा न करें। Delete link से data पहले भी हटा
  सकते हैं। Download backup में data स्थानीय HTML में save होता है।
* फोटो automatically compressed हैं; 16 फोटो तक और प्रति surprise करीब
  3 MB upload limit। Public API में IP + domain rate limit है; यह सामान्य
  abuse कम करता है, पूर्ण spam/security protection नहीं है।
* अगर किसी पुराने HTML के text-only #wish लिंक को खोलेंगे तो वह भी काम
  करना चाहिए। नए फोटो links #surprise=... से शुरू होते हैं।

LOCAL CHECK
-----------
npm test

Mock storage tests check creation, reading from another request, deletion
authorization, expiry, photo limits, payload size and origin checks.
These are unit tests; a live Netlify deployment is still required for a real
end-to-end test.

Official docs:
https://docs.netlify.com/build/data-and-storage/netlify-blobs/
https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
