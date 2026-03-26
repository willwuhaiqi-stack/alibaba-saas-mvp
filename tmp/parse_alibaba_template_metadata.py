import json
from pathlib import Path
from openpyxl import load_workbook
template_path = Path(r'''D:\3.21agent\tmp\alibaba-official-template.xlsx''')
output_path = Path(r'''D:\3.21agent\tmp\alibaba-template-metadata.json''')
wb = load_workbook(template_path, data_only=False)
template = wb['Template']
template_hide = wb['Template_hide']
keys = [template_hide.cell(row=3, column=i).value for i in range(1, template_hide.max_column + 1)]
headers = [template.cell(row=1, column=i).value for i in range(1, template.max_column + 1)]
metas = [template_hide.cell(row=5, column=i).value for i in range(1, template_hide.max_column + 1)]
samples = [template.cell(row=2, column=i).value for i in range(1, template.max_column + 1)]
fields = []
for idx, key in enumerate(keys, start=1):
    if not key:
        continue
    meta = metas[idx - 1]
    meta_text = str(meta) if meta is not None else ''
    required = '"isRequired":true' in meta_text or "'isRequired':true" in meta_text
    fields.append({
        'fieldKey': str(key),
        'header': None if headers[idx - 1] is None else str(headers[idx - 1]),
        'required': required,
        'sampleValue': None if samples[idx - 1] is None else str(samples[idx - 1]),
        'metadataPreview': meta_text[:500] if meta_text else None,
    })
required_keys = [field['fieldKey'] for field in fields if field['required']]
available_keys = [field['fieldKey'] for field in fields]
shipping_field = next((field for field in fields if field['fieldKey'] == 'shippingTemplateId'), None)
logistics_field = next((field for field in fields if field['fieldKey'] == 'logisticsProperty'), None)
detail_fields = [field for field in fields if 'detail' in field['fieldKey'].lower() or 'desc' in field['fieldKey'].lower()]
output = {
    'templatePath': str(template_path),
    'requiredFieldKeys': required_keys,
    'availableFieldKeys': available_keys,
    'shippingTemplateField': shipping_field,
    'logisticsPropertyField': logistics_field,
    'detailFields': detail_fields,
}
output_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding='utf-8')