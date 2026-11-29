import base64
import io
import unittest
import zipfile
import xml.etree.ElementTree as ET
from PIL import Image
from gt_export import build_gtzip

def png():
    out=io.BytesIO();Image.new('RGBA',(1920,1080),'navy').save(out,format='PNG')
    return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()

class ExportTests(unittest.TestCase):
    def payload(self):
        image=png()
        return {'thumbnail':image,'layers':[
            {'type':'image','name':'visitor_logo','data':image},
            {'type':'text','name':'visitor_name','value':'A & B <School>','x':100,'y':600,'w':700,'h':100,'size':70,'color':'#ffffff','align':'center'}]}

    def test_editable_text_and_resource_references(self):
        with zipfile.ZipFile(io.BytesIO(build_gtzip(self.payload()))) as z:
            self.assertIsNone(z.testzip())
            doc=ET.fromstring(z.read('document.xml'));res=ET.fromstring(z.read('resources.xml'))
            self.assertEqual(doc.find('.//TextBlock').attrib['Text'],'A & B <School>')
            ref=doc.find('.//Bitmap').attrib['Source']
            resource=next(r for r in res if r.attrib['filename']==ref)
            self.assertIn(resource.find('source').attrib['guid'],z.namelist())
            self.assertEqual(doc.find('.//Rectangle').attrib['Dimensions'],'276,276,0')

    def test_exports_have_independent_resource_ids(self):
        ids=[]
        for _ in range(2):
            with zipfile.ZipFile(io.BytesIO(build_gtzip(self.payload()))) as z:
                ids.append(ET.fromstring(z.read('resources.xml')).find('.//source').attrib['guid'])
        self.assertNotEqual(*ids)

    def test_condensed_font_survives_editable_export(self):
        p=self.payload();p['layers'][1].update(font='Impact',weight=400)
        with zipfile.ZipFile(io.BytesIO(build_gtzip(p))) as z:
            text=ET.fromstring(z.read('document.xml')).find('.//TextBlock')
            self.assertEqual(text.attrib['FontFamily'],'Impact')
            self.assertEqual(text.attrib['FontWeight'],'Normal')

    def test_duplicate_names_rejected(self):
        p=self.payload();p['layers'].append(p['layers'][0])
        with self.assertRaises(ValueError):build_gtzip(p)

    def test_invalid_image_rejected(self):
        p=self.payload();p['layers'][0]['data']='data:image/png;base64,invalid'
        with self.assertRaises(ValueError):build_gtzip(p)

    def test_template_specific_logo_area(self):
        p=self.payload();p['layers'][0]['box']=[1541,277,1761,497]
        with zipfile.ZipFile(io.BytesIO(build_gtzip(p))) as z:
            rect=ET.fromstring(z.read('document.xml')).find('.//Rectangle')
            self.assertEqual(rect.attrib['Dimensions'],'220,220,0')
            self.assertEqual(rect.attrib['Location'],'1541,277,0')

    def test_invalid_logo_areas_rejected(self):
        for box in [[0,0,1921,100],[-1,0,100,100],[100,100,50,50],[0,0,float('nan'),100],[10,10,10.1,10.1]]:
            with self.subTest(box=box):
                p=self.payload();p['layers'][0]['box']=box
                with self.assertRaises(ValueError):build_gtzip(p)

if __name__=='__main__':unittest.main()
