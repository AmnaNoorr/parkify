const formidable = require('formidable');

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = formidable({ multiples: true });
    form.parse(req, (err, fields, files) => {
      if (err) return reject(err);
      const normalizedFields = {};
      for (const [k, v] of Object.entries(fields || {})) {
        normalizedFields[k] = Array.isArray(v) ? v[0] : v;
      }
      const normalizedFiles = {};
      for (const [k, v] of Object.entries(files || {})) {
        normalizedFiles[k] = Array.isArray(v) ? v[0] : v;
      }
      resolve({ fields: normalizedFields, files: normalizedFiles });
    });
  });
}

module.exports = { parseForm };
