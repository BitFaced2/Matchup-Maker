"""Create editable GT titles from the same scene used by the canvas preview."""
import base64
import io
import math
import re
import uuid
import zipfile
import xml.etree.ElementTree as ET
from PIL import Image


def png_data(value):
    if not isinstance(value, str) or not value.startswith('data:image/png;base64,'):
        raise ValueError('Expected a PNG layer')
    raw = base64.b64decode(value.split(',', 1)[1], validate=True)
    with Image.open(io.BytesIO(raw)) as im:
        if im.size != (1920, 1080) or im.format != 'PNG':
            raise ValueError('Layers must be 1920 x 1080 PNG images')
    return raw


def build_gtzip(payload):
    layers = payload.get('layers', [])
    if not 1 <= len(layers) <= 40:
        raise ValueError('Invalid layer count')
    doc = ET.Element('Composition', Width='1920', Height='1080')
    resources = ET.Element('resources')
    files = {}
    names = set()
    for item in layers:
        name = item.get('name', '')
        if not re.fullmatch(r'[a-z][a-z0-9_]{0,63}', name) or name in names:
            raise ValueError('Invalid or repeated layer name')
        names.add(name)
        layer = ET.SubElement(doc, 'Layer', Name=name + '_layer', Dimensions='1920,1080,0', Locked='False')
        container = ET.SubElement(layer, 'Layer.Composition')
        comp = ET.SubElement(container, 'Composition', Width='1920', Height='1080')
        if item['type'] == 'image':
            raw = png_data(item['data'])
            im = Image.open(io.BytesIO(raw)).convert('RGBA')
            # Each template supplies its logo/replacement area. Keep the original
            # Hardwood defaults for clients created before template selection.
            box = item.get('box')
            if box is not None:
                if (not isinstance(box, (list, tuple)) or len(box) != 4
                        or any(type(n) not in (int, float) or not math.isfinite(n) for n in box)
                        or not 0 <= box[0] < box[2] <= 1920
                        or not 0 <= box[1] < box[3] <= 1080):
                    raise ValueError('Invalid image replacement area')
                box = tuple(round(n) for n in box)
                if box[0] == box[2] or box[1] == box[3]:
                    raise ValueError('Empty image replacement area')
            else:
                box = {'visitor_logo': (342, 316, 618, 592), 'home_logo': (1302, 316, 1578, 592)}.get(name)
            box = box or im.getbbox()
            if not box:
                doc.remove(layer)
                continue
            left, top, right, bottom = box
            out = io.BytesIO()
            im.crop(box).save(out, format='PNG')
            guid, folder = str(uuid.uuid4()), str(uuid.uuid4())
            filename = folder + '\\' + name + '.png'
            resource = ET.SubElement(resources, 'resource', filename=filename)
            ET.SubElement(resource, 'source', guid=guid).text = filename
            files[guid] = out.getvalue()
            rect = ET.SubElement(comp, 'Rectangle', Name=name, Dimensions=f'{right-left},{bottom-top},0', Location=f'{left},{top},0')
            fill = ET.SubElement(rect, 'Rectangle.Fill')
            brush = ET.SubElement(fill, 'Brush', Type='Bitmap', Color='#FFFFFFFF')
            ET.SubElement(ET.SubElement(brush, 'Brush.Bitmap'), 'Bitmap', Source=filename)
        elif item['type'] == 'text':
            value = str(item['value'])
            if len(value) > 160:
                raise ValueError('Text too long')
            for field in ('x', 'y', 'w', 'h', 'size'):
                if not isinstance(item[field], (int, float)) or not 0 <= item[field] <= 1920:
                    raise ValueError('Invalid text geometry')
            if not re.fullmatch(r'#[0-9a-fA-F]{6}', item['color']):
                raise ValueError('Invalid text color')
            tb = ET.SubElement(comp, 'TextBlock', Name=name,
                Dimensions=f"{item['w']},{item['h']},0", Location=f"{item['x']},{item['y']},0",
                Text=value, FontFamily='Impact' if item.get('font') == 'Impact' else 'Arial', FontSize=str(item['size']), FontWeight='Normal' if item.get('weight', 700) < 700 else 'Bold',
                TextAlign={'left':'Left', 'center':'Center', 'right':'Right'}[item['align']],
                VerticalAlign='Top', TextWordWrapping='NoWrap', IgnoreOverhang='True')
            ET.SubElement(ET.SubElement(tb, 'TextBlock.Fill'), 'Brush', Color='#FF'+item['color'][1:])
        else:
            raise ValueError('Unknown layer type')
    files['document.xml'] = ET.tostring(doc, encoding='utf-8', xml_declaration=True)
    files['resources.xml'] = ET.tostring(resources, encoding='utf-8', xml_declaration=True)
    with Image.open(io.BytesIO(png_data(payload['thumbnail']))) as thumb:
        thumb.thumbnail((480,270))
        out=io.BytesIO(); thumb.save(out, format='PNG'); files['thumbnail.png']=out.getvalue()
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as archive:
        for name, raw in files.items():
            archive.writestr(name, raw)
    return out.getvalue()
