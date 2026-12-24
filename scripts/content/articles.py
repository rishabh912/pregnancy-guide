"""Parses the weekly articles (content/weeks/*.md) and in-depth topics (content/topics.md).
Markup: {key key} = source marker, [[id|text]] = link to another page, **bold**, "- " = list item."""

import re, glob, html

N = 'https://www.nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy/'
O = 'https://womenshealth.gov/pregnancy/'
MY = 'https://www.mayoclinic.org/healthy-lifestyle/pregnancy-week-by-week/in-depth/fetal-development/'
# url, title, date shown on the source, day we read it (the saved copy's date where that is older)
SRC = {
    'who': (
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC5261648/',
        'Kiserud and others: The World Health Organization fetal growth charts, PLOS Medicine',
        'January 2017',
        '2026-12-23',
    ),
    'sga': (
        'https://medlineplus.gov/ency/article/002302.htm',
        'MedlinePlus: Small for gestational age',
        'reviewed August 2025',
        '2026-12-08',
    ),
    'lga': (
        'https://medlineplus.gov/ency/article/002248.htm',
        'MedlinePlus: Large for gestational age',
        'reviewed August 2025',
        '2026-11-22',
    ),
    'iugr': (
        'https://medlineplus.gov/ency/article/001500.htm',
        'MedlinePlus: Intrauterine growth restriction',
        'reviewed October 2024',
        '2026-12-21',
    ),
    'm': (
        'https://medlineplus.gov/ency/article/002398.htm',
        'MedlinePlus: Fetal development',
        'reviewed August 2025',
        '2026-12-22',
    ),
    'y1': (
        'https://www.mayoclinic.org/prenatal-care/art-20045302',
        'Mayo Clinic: Fetal development, first trimester',
        'March 2025',
        '2026-12-22',
    ),
    'y2': (MY + 'art-20046151', 'Mayo Clinic: Fetal development, second trimester', 'March 2025', '2026-12-22'),
    'y3': (MY + 'art-20045997', 'Mayo Clinic: Fetal development, third trimester', 'March 2025', '2026-12-22'),
    'c': (
        'https://my.clevelandclinic.org/health/articles/7247-fetal-development-stages-of-growth',
        'Cleveland Clinic: Fetal development',
        'reviewed March 2024',
        '2026-12-22',
    ),
    'o': (
        O + 'youre-pregnant-now-what/stages-pregnancy',
        'Office on Women’s Health: Stages of pregnancy',
        'updated September 2025',
        '2026-12-22',
    ),
    'visit2': (
        'https://medlineplus.gov/ency/patientinstructions/000557.htm',
        'MedlinePlus (NIH): Prenatal care in your second trimester',
        'reviewed 5/29/2026',
        '2026-12-23',
    ),
    'visit3': (
        'https://medlineplus.gov/ency/patientinstructions/000558.htm',
        'MedlinePlus (NIH): Prenatal care in your third trimester',
        'reviewed 5/29/2026',
        '2026-12-23',
    ),
    'quad': (
        'https://medlineplus.gov/ency/article/007311.htm',
        'MedlinePlus (NIH): Quadruple screen test',
        'reviewed 3/17/2026',
        '2026-12-23',
    ),
    'amnio': (
        'https://medlineplus.gov/ency/article/003921.htm',
        'MedlinePlus (NIH): Amniocentesis',
        'reviewed 8/18/2025',
        '2026-12-23',
    ),
    'aches': (
        'https://medlineplus.gov/ency/patientinstructions/000580.htm',
        'MedlinePlus (NIH): Aches and pains during pregnancy',
        'reviewed 11/8/2024',
        '2026-12-23',
    ),
    'night': (
        'https://medlineplus.gov/ency/patientinstructions/000559.htm',
        'MedlinePlus (NIH): Problems sleeping during pregnancy',
        'reviewed 5/29/2026',
        '2026-12-23',
    ),
    'inlabor': (
        'https://medlineplus.gov/ency/patientinstructions/000508.htm',
        'MedlinePlus (NIH): Am I in labor?',
        'reviewed 5/29/2026',
        '2026-12-23',
    ),
    'terms': (
        'https://www.nichd.nih.gov/ncmhep/initiatives/know-your-terms/moms',
        'NICHD (NIH): Know Your Terms: Moms-to-be',
        'reviewed 6/2/2022',
        '2026-12-23',
    ),
    'felt': (
        'https://www.nhs.uk/pregnancy/keeping-well/your-babys-movements/',
        'NHS: Your baby’s movements',
        'reviewed July 2024',
        '2026-12-23',
    ),
    'bfpain': (
        'https://womenshealth.gov/its-only-natural/overcoming-challenges/common-questions-about-breastfeeding-and-pain',
        'Office on Women’s Health: Common questions about breastfeeding and pain',
        'November 2025',
        '2026-12-23',
    ),
    'crying': (
        'https://www.nhs.uk/baby/caring-for-a-newborn/soothing-a-crying-baby/',
        'NHS: Soothing a crying baby',
        'reviewed April 2026',
        '2026-12-22',
    ),
    'cdcmood': (
        'https://www.cdc.gov/reproductive-health/depression/index.html',
        'CDC: Symptoms of depression among women',
        'May 2024',
        '2026-12-23',
    ),
    'gain': (
        'https://www.cdc.gov/maternal-infant-health/pregnancy-weight/index.html',
        'CDC: Weight gain during pregnancy',
        'May 2024',
        '2026-12-23',
    ),
    'mover': (
        'https://www.mayoclinic.org/healthy-lifestyle/pregnancy-week-by-week/in-depth/overdue-pregnancy/art-20048287',
        'Mayo Clinic: Overdue pregnancy',
        'March 2025',
        '2026-12-23',
    ),
    'late': (
        'https://www.aafp.org/pubs/afp/issues/2014/0801/p160.html',
        'American Family Physician: Common questions about late-term and postterm pregnancy',
        'August 2014',
        '2026-12-23',
    ),
    'trials': (
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC7389871/',
        'Cochrane review: Induction of labour at or beyond 37 weeks',
        'July 2020',
        '2026-12-23',
    ),
    'tests': (
        O + 'youre-pregnant-now-what/prenatal-care-and-tests',
        'Office on Women’s Health: Prenatal care and tests',
        'updated September 2025',
        '2026-12-22',
    ),
    'comp': (
        O + 'youre-pregnant-now-what/pregnancy-complications',
        'Office on Women’s Health: Pregnancy complications',
        'updated March 2026',
        '2026-12-22',
    ),
    'body': (
        O + 'youre-pregnant-now-what/body-changes-and-discomforts',
        'Office on Women’s Health: Body changes and discomforts',
        'updated 2025',
        '2026-12-22',
    ),
    'safe': (
        O + 'youre-pregnant-now-what/staying-healthy-and-safe',
        'Office on Women’s Health: Staying healthy and safe',
        'updated December 2026',
        '2026-12-22',
    ),
    'twins': (
        O + 'youre-pregnant-now-what/twins-triplets-and-other-multiples',
        'Office on Women’s Health: Twins, triplets and other multiples',
        'updated September 2025',
        '2026-12-22',
    ),
    'labor': (
        O + 'childbirth-and-beyond/labor-and-birth',
        'Office on Women’s Health: Labor and birth',
        'updated September 2025',
        '2026-12-22',
    ),
    'hours': (
        O + 'childbirth-and-beyond/your-babys-first-hours-life',
        'Office on Women’s Health: Your baby’s first hours of life',
        'updated September 2025',
        '2026-12-22',
    ),
    'tips': (
        'https://www.nhs.uk/best-start-in-life/pregnancy/preparing-for-labour-and-birth/tips-for-your-birthing-partner-or-partners/',
        'NHS: Tips for your birthing partner',
        '',
        '2026-12-17',
    ),
    'breech': (
        'https://medlineplus.gov/ency/patientinstructions/000623.htm',
        'MedlinePlus: Breech birth',
        'reviewed November 2024',
        '2026-12-22',
    ),
    'overdue': (
        'https://medlineplus.gov/ency/patientinstructions/000515.htm',
        'MedlinePlus: When you pass your due date',
        'reviewed May 2026',
        '2026-12-22',
    ),
    'gbs': (
        'https://medlineplus.gov/ency/patientinstructions/000511.htm',
        'MedlinePlus: Group B streptococcus in pregnancy',
        'reviewed May 2026',
        '2026-12-22',
    ),
    'rh': (
        'https://medlineplus.gov/rhincompatibility.html',
        'MedlinePlus: Rh incompatibility',
        'updated July 2025',
        '2026-12-22',
    ),
    'signs': (
        'https://www.cdc.gov/hearher/maternal-warning-signs/',
        'CDC: Urgent maternal warning signs',
        'May 2024',
        '2026-12-22',
    ),
    'aspirin': (
        'https://uspstf.ahrq.gov/uspstf/recommendation/low-dose-aspirin-use-for-the-prevention-of-morbidity-and-mortality-from-preeclampsia-preventive-medication',
        'US Preventive Services Task Force: Low-dose aspirin and preeclampsia',
        'September 2021',
        '2026-12-22',
    ),
    'food': (
        'https://www.foodsafety.gov/people-at-risk/pregnant-women',
        'FoodSafety.gov: Pregnant women',
        'reviewed October 2026',
        '2026-12-22',
    ),
    'nfood': (
        'https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/',
        'NHS: Foods to avoid in pregnancy',
        'reviewed June 2026',
        '2026-12-22',
    ),
    'sweet': (
        'https://www.fda.gov/food/food-additives-petitions/aspartame-and-other-sweeteners-food',
        'FDA: Aspartame and other sweeteners',
        'February 2025',
        '2026-12-22',
    ),
    'heat': (
        'https://mothertobaby.org/fact-sheets/hyperthermia-pregnancy/',
        'MotherToBaby: Fever and overheating',
        'February 2025',
        '2026-12-22',
    ),
    'lorat': (
        'https://mothertobaby.org/fact-sheets/loratadine-pregnancy/',
        'MotherToBaby: Loratadine',
        'February 2026',
        '2026-12-20',
    ),
    'cetir': ('https://mothertobaby.org/fact-sheets/cetirizine/', 'MotherToBaby: Cetirizine', 'October 2024', '2026-12-22'),
    'benad': (
        'https://mothertobaby.org/fact-sheets/diphenhydramine-pregnancy/',
        'MotherToBaby: Diphenhydramine',
        'December 2024',
        '2026-12-22',
    ),
    'pseudo': ('https://www.nhs.uk/medicines/pseudoephedrine/', 'NHS: Pseudoephedrine', 'reviewed September 2026', '2026-12-19'),
    'dxm': (
        'https://mothertobaby.org/fact-sheets/dextromethorphan/',
        'MotherToBaby: Dextromethorphan',
        'July 2026',
        '2026-12-22',
    ),
    'calc': (
        'https://mothertobaby.org/fact-sheets/calcium-carbonate-pregnancy/',
        'MotherToBaby: Calcium carbonate',
        'October 2025',
        '2026-12-22',
    ),
    'famot': ('https://mothertobaby.org/fact-sheets/famotidine/', 'MotherToBaby: Famotidine', 'April 2024', '2026-12-22'),
    'docus': (
        'https://mothertobaby.org/fact-sheets/docusate-sodium-pregnancy/',
        'MotherToBaby: Docusate',
        'January 2025',
        '2026-12-21',
    ),
    'doxy': (
        'https://mothertobaby.org/fact-sheets/doxylamine-succinate-pyridoxine-hydrochloride-diclegisdiclectin-pregnancy/',
        'MotherToBaby: Doxylamine and vitamin B6',
        'March 2025',
        '2026-12-22',
    ),
    'clotri': ('https://mothertobaby.org/fact-sheets/clotrimazole/', 'MotherToBaby: Clotrimazole', 'January 2026', '2026-12-22'),
    'fluco': ('https://www.nhs.uk/medicines/fluconazole/', 'NHS: Fluconazole', 'reviewed October 2026', '2026-12-21'),
    'mela': ('https://mothertobaby.org/fact-sheets/melatonin/', 'MotherToBaby: Melatonin', 'May 2026', '2026-12-22'),
    'ginger': ('https://mothertobaby.org/fact-sheets/ginger-pregnancy/', 'MotherToBaby: Ginger', 'December 2024', '2026-12-22'),
    'vape': (
        'https://www.cdc.gov/maternal-infant-health/pregnancy-substance-abuse/e-cigarettes.html',
        'CDC: E-cigarettes and pregnancy',
        'May 2024',
        '2026-12-19',
    ),
    'canna': (
        'https://www.cdc.gov/cannabis/health-effects/pregnancy.html',
        'CDC: Cannabis and pregnancy',
        'January 2025',
        '2026-12-18',
    ),
    'hair': (
        'https://mothertobaby.org/fact-sheets/hair-treatments-pregnancy/',
        'MotherToBaby: Hair treatments',
        'June 2026',
        '2026-12-22',
    ),
    'nail': (
        'https://mothertobaby.org/baby-blog/nailing-down-the-facts-nail-treatment-safety-in-pregnancy/',
        'MotherToBaby: Nail treatments',
        'January 2025',
        '2026-12-22',
    ),
    'acne': (
        'https://mothertobaby.org/fact-sheets/topical-acne-treatments-pregnancy/',
        'MotherToBaby: Topical acne treatments',
        'February 2026',
        '2026-12-21',
    ),
    'botox': ('https://mothertobaby.org/fact-sheets/onabotulinumtoxina/', 'MotherToBaby: Botox', 'January 2026', '2026-12-22'),
    'tan': ('https://mothertobaby.org/fact-sheets/sunless-tanners/', 'MotherToBaby: Sunless tanners', 'March 2026', '2026-12-22'),
    'tattoo': (
        'https://mothertobaby.org/baby-blog/tattoos-and-piercings-during-pregnancy-and-breastfeeding/',
        'MotherToBaby: Tattoos and piercings',
        'November 2026',
        '2026-12-22',
    ),
    'deet': (
        'https://mothertobaby.org/fact-sheets/insect-repellents/',
        'MotherToBaby: Insect repellents',
        'July 2026',
        '2026-12-21',
    ),
    'paint': ('https://mothertobaby.org/fact-sheets/paint-pregnancy/', 'MotherToBaby: Paint', 'November 2024', '2026-12-22'),
    'lead': (
        'https://www.cdc.gov/lead-prevention/prevention/foods-cosmetics-medicines.html',
        'CDC: Lead in foods, cosmetics and medicines',
        'August 2025',
        '2026-12-10',
    ),
    'loss': (
        'https://womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-loss',
        'Office on Women’s Health: Pregnancy loss',
        'updated February 2021',
        '2026-12-22',
    ),
    'monitor': (
        'https://medlineplus.gov/ency/patientinstructions/000485.htm',
        'MedlinePlus: Monitoring your baby before labor',
        'reviewed May 2026',
        '2026-12-22',
    ),
    'panel': (
        'https://medlineplus.gov/lab-tests/prenatal-panel/',
        'MedlinePlus: Prenatal panel',
        'updated September 2024',
        '2026-12-22',
    ),
    'bp': (
        'https://www.cdc.gov/high-blood-pressure/about/high-blood-pressure-during-pregnancy.html',
        'CDC: High blood pressure during pregnancy',
        'October 2026',
        '2026-12-22',
    ),
    'bplog': (
        'https://preeclampsia.org/public/frontend/assets/img/gallery/pdf/Cuff%20Kit%20Blood%20Pressure%20Log%20(English)%202024.pdf',
        'Preeclampsia Foundation: Blood pressure log',
        '2024',
        '2026-12-22',
    ),
    'vag': (
        'https://medlineplus.gov/ency/patientinstructions/000628.htm',
        'MedlinePlus: After a vaginal delivery',
        'reviewed November 2024',
        '2026-12-22',
    ),
    'cs': (
        'https://medlineplus.gov/ency/patientinstructions/000624.htm',
        'MedlinePlus: Going home after a C-section',
        'reviewed November 2024',
        '2026-12-22',
    ),
    'wic': ('https://www.fna.usda.gov/wic/eligibility', 'USDA: WIC eligibility', 'updated November 2026', '2026-12-22'),
    'hc': (
        'https://www.healthcare.gov/what-if-im-pregnant-or-plan-to-get-pregnant/',
        'HealthCare.gov: Coverage if you’re pregnant',
        '',
        '2026-12-22',
    ),
    'hstart': ('https://www.hrsa.gov/services/healthy-start', 'HRSA: Healthy Start', 'reviewed December 2024', '2026-12-22'),
    'honey': (
        'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html',
        'CDC: Foods and drinks to avoid for babies',
        'updated December 2026',
        '2026-12-22',
    ),
    'cord': (
        'https://medlineplus.gov/ency/article/001926.htm',
        'MedlinePlus: Umbilical cord care',
        'reviewed October 2025',
        '2026-12-22',
    ),
    'hr': ('https://www.nichd.nih.gov/health/topics/factsheets/high-risk', 'NICHD: High-risk pregnancy', '', '2026-10-23'),
    'visit': (
        'https://www.hrsa.gov/services/maternal-infant-early-childhood-home-visiting-program',
        'HRSA: Home visiting program',
        'reviewed December 2024',
        '2026-10-17',
    ),
}
READ = {
    14: 15,
    17: 15,
    25: 16,
    27: 16,
    29: 19,
    10: 21,
    15: 21,
    **{k: 21 for k in [18, 19, 20, 21, 22, 23, 24, 26, 31, 32, 33, 34, 35, 36, 37, 39, 40]},
}
for w in range(4, 42):
    t = '1st' if w < 13 else '2nd' if w < 28 else '3rd'
    SRC['n%d' % w] = (
        N + '%s-trimester/week-%d/' % (t, w),
        'NHS: Week-by-week guide, week %d' % w,
        '',
        '2026-12-%02d' % READ.get(w, 22),
    )
VAGUE = {
    'https://www.cdc.gov/folic-acid/about/index.html': 'CDC: Folic acid',
    'https://www.cdc.gov/reproductive-health/infertility-faq/index.html': 'CDC: Infertility',
    'https://www.nhs.uk/conditions/miscarriage/symptoms/': 'NHS: Miscarriage symptoms',
    'https://medlineplus.gov/ency/article/003119.htm': 'MedlinePlus: Morning sickness',
    'https://www.nhs.uk/pregnancy/complications/severe-vomiting/': 'NHS: Severe vomiting in pregnancy',
    'https://www.cdc.gov/birth-defects/screening/index.html': 'CDC: Screening for birth defects',
    'https://medlineplus.gov/ency/article/000896.htm': 'MedlinePlus: Gestational diabetes',
    'https://www.cdc.gov/maternal-infant-health/pregnancy-weight/index.html': 'CDC: Weight gain during pregnancy',
    'https://www.cdc.gov/physical-activity-basics/guidelines/healthy-pregnant-or-postpartum-women.html': 'CDC: Physical activity in pregnancy',
    'https://www.nhs.uk/pregnancy/keeping-well/reducing-the-risk-of-stillbirth/': 'NHS: Reducing the risk of stillbirth',
    'https://medlineplus.gov/ency/article/000898.htm': 'MedlinePlus: Preeclampsia',
    'https://www.cdc.gov/vaccines-pregnancy/hcp/vaccination-guidelines/index.html': 'CDC: Vaccines in pregnancy',
    'https://www.nhs.uk/pregnancy/labour-and-birth/signs-that-labour-has-begun/': 'NHS: Signs that labour has begun',
    'https://medlineplus.gov/ency/patientinstructions/000486.htm': 'MedlinePlus: Preterm labor',
    'https://www.nhs.uk/pregnancy/labour-and-birth/your-body/': 'NHS: Your body after the birth',
    'https://www.cdc.gov/infant-toddler-nutrition/breastfeeding/newborn-basics.html': 'CDC: Newborn breastfeeding basics',
    'https://www.nhs.uk/pregnancy/keeping-well/infections-that-may-affect-your-baby/': 'NHS: Infections that may affect your baby',
    'https://www.nhs.uk/best-start-in-life/pregnancy/using-hair-dye-in-pregnancy-is-it-safe/': 'NHS: Hair dye in pregnancy',
    'https://www.cdc.gov/mmwr/preview/mmwrhtml/mm6133a1.htm': 'CDC: Lead poisoning and Ayurvedic medicines, 2012',
    'https://womenshealth.gov/a-z-topics/pregnancy-tests': 'Office on Women’s Health: Pregnancy tests',
    'https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive': 'Office on Women’s Health: Trying to conceive',
    'https://womenshealth.gov/mental-health/mental-health-conditions/postpartum-depression': 'Office on Women’s Health: Postpartum depression',
    'https://mchb.hrsa.gov/programs-impact/national-maternal-mental-health-hotline': 'HRSA: National Maternal Mental Health Hotline',
    'https://safetosleep.nichd.nih.gov/reduce-risk/back-sleeping': 'NIH Safe to Sleep: Back sleeping',
    'https://safetosleep.nichd.nih.gov/reduce-risk/safe-sleep-environment': 'NIH Safe to Sleep: Sleep space',
}
CALL = 'Call your doctor or midwife'


class Book:
    def __init__(s, answers, checked):
        s.src = []
        s.by = {}
        s.checked = checked
        s.ans = {}
        for k, v in SRC.items():
            s.add(*v)
        for a in answers:
            s.ans[a['id']] = re.findall(r'<a href="(http[^"]+)">(.*?)</a>', a['evidence'] + a['body'])

    def add(s, url, title, when, read):
        key = url.split('?')[0].rstrip('/')
        if key not in s.by:
            s.by[key] = len(s.src)
            s.src.append({'u': url, 't': title, 'd': when, 'r': read})
        return s.by[key]

    def keys(s, txt, week):
        out = []
        for k in txt.split():
            if k.startswith('a:'):
                assert s.ans[k[2:]], k
                for u, t in s.ans[k[2:]]:
                    t = VAGUE.get(u, html.unescape(re.sub('<[^>]+>', '', t)))
                    t = t[0].upper() + t[1:]
                    out.append(s.add(u, t, '', s.checked.get(k[2:], s.checked['default'])))
                continue
            if k == 'n':
                k = 'n%d' % week
            if k == 't':
                k = 'tests'
            if k == 'p':
                k = 'tips'
            if re.fullmatch(r'y\d*', k):
                w = int(k[1:] or week)
                k = 'y1' if w < 13 else 'y2' if w < 28 else 'y3'
            v = SRC[k]
            out.append(s.add(*v))
        return list(dict.fromkeys(out))

    def inline(s, t, week):
        t = html.escape(t, quote=False).replace("'", '’')
        t = re.sub(r'"([^"]*)"', r'“\1”', t)
        t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
        t = re.sub(
            r'\[\[([\w-]+)\|(.+?)\]\]',
            lambda m: '<a href="#%s">%s</a>' % (m[1] if m[1] in ('urgent-signs', 'my-details', 'logs') else 'a-' + m[1], m[2]),
            t,
        )
        t = re.sub(r'\[([^\]]+)\]\((https://[^)]+)\)', r'<a href="\2">\1</a>', t)
        return re.sub(r'\s*\{([^}]+)\}', lambda m: '<sup data-c="%s"></sup>' % ','.join(map(str, s.keys(m[1], week))), t)

    def body(s, lines, week=0):
        h = ''
        li = False
        for l in lines:
            if l.startswith('- '):
                if not li:
                    h += '<ul>'
                    li = True
                h += '<li>%s</li>' % s.inline(l[2:], week)
            else:
                if li:
                    h += '</ul>'
                    li = False
                h += '<p>%s</p>' % s.inline(l, week)
        return h + ('</ul>' if li else '')

    def topics(s, path):
        out = []
        for b in re.split(r'^# ', open(path, encoding='utf8').read(), flags=re.M)[1:]:
            L = [x.rstrip() for x in b.split('\n') if x.strip()]
            i, q, kw, *st = [x.strip() for x in L[0].split('|')]
            out.append(
                {
                    'id': i,
                    'stage': st[0] if st else 'topic',
                    'q': q.replace("'", '’'),
                    'kw': kw,
                    'body': s.body(L[1:]),
                    'evidence': '',
                    'kind': 'topic',
                }
            )
        return out

    def safe(s, path, ids):
        out = []
        for l in open(path, encoding='utf8'):
            l = l.strip()
            if not l or l.startswith('//'):
                continue
            n, kw, g, v, a, to = [x.strip() for x in l.split(' | ')]
            assert v in ('ok', 'limit', 'avoid', 'ask') and '{' in a and to in ids, l
            h = s.inline(a, 0)
            c = [int(i) for x in re.findall(r'data-c="([\d,]+)"', h) for i in x.split(',')]
            out.append(
                {
                    'id': re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-'),
                    'n': n,
                    'kw': kw,
                    'g': g,
                    'v': v,
                    'a': h,
                    'to': to,
                    'asof': min(s.src[i]['r'] for i in c),
                }
            )
        return out

    def weeks(s, paths):
        out = {}
        for p in sorted(glob.glob(paths)):
            for b in re.split(r'^# ', open(p, encoding='utf8').read(), flags=re.M)[1:]:
                L = [x.rstrip() for x in b.split('\n') if x.strip()]
                w = int(L[0])
                tp = []
                secs = []
                cur = []
                name = ''
                for l in L[1:]:
                    if l.startswith('@topics'):
                        tp = l.split()[1:]
                    elif l.startswith('## '):
                        secs.append((name, cur))
                        name = l[3:]
                        cur = []
                    else:
                        cur.append(l)
                secs.append((name, cur))
                out[w] = {
                    'intro': s.body(secs[0][1], w),
                    'topics': tp,
                    'secs': [
                        {
                            'h': n,
                            'b': s.body(c, w)
                            + (
                                (
                                    '<p class="dim">Based on the CDC and Office on Women’s Health warning signs%s, with this week’s own points.</p>'
                                    % s.inline('{signs comp}', w)
                                )
                                if n == CALL
                                else ''
                            ),
                        }
                        for n, c in secs[1:]
                    ],
                }
        return out
