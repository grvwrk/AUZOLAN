import sys
def lin(c):
    c/=255
    return c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
def L(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16) for i in (0,2,4)]
    return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def cr(a,b):
    la,lb=L(a),L(b)
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
if __name__=="__main__":
    bgs={'carbon':'#08090B','graphite':'#16181C','graphite2':'#1E2126','porcelain':'#F4F4F0','porcelain2':'#E8E8E2'}
    cands={
     'porcelain':'#F4F4F0','titanium':'#92969C','lime':'#C7FA75','blue':'#5C9EFF',
     'warning':'#F2B84B','failure':'#FF6B5E','recovery':'#6FE3D2','disc-dim':'#6B7077','disc2':'#7D828A',
     'ink':'#0E1013','ink2':'#4A4E55','ink3':'#5B5F66',
     'lime-ink':'#4A7A00','lime-ink2':'#3F6B00','blue-ink':'#1F5FCC','blue-ink2':'#2458C4',
     'warn-ink':'#8A5A00','warn-ink2':'#7A4F00','fail-ink':'#C23A2E','fail-ink2':'#B3261E','rec-ink':'#007C70','rec-ink2':'#00695F',
    }
    for bn,b in bgs.items():
        print('==',bn,b)
        for n,c in cands.items(): print(f'  {n:10s} {c} {cr(c,b):5.2f}')
    print('carbon on lime',cr('#08090B','#C7FA75'),'porcelain on graphite',cr('#F4F4F0','#16181C'),'carbon on porcelain',cr('#08090B','#F4F4F0'))
    print('carbon on blue',cr('#08090B','#5C9EFF'),'carbon on warn',cr('#08090B','#F2B84B'),'carbon on fail',cr('#08090B','#FF6B5E'))
    print('rule on carbon',cr('#2A2E35','#08090B'),'rule-strong',cr('#3A3F47','#08090B'),'titanium on porcelain',cr('#92969C','#F4F4F0'))
