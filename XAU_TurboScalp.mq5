#property strict
#include <Trade/Trade.mqh>

CTrade trade;

//--- Money & risk
input double   InpLotPerTrade      = 0.01;      // Lot per order
input double   InpMaxTotalLots     = 0.05;      // Max total lots
input int      InpMaxPositions     = 5;         // Max simultaneous positions

//--- Indicators
input int      InpFastEMA          = 10;
input int      InpSlowEMA          = 30;
input int      InpRSIPeriod        = 14;
input double   InpRSIBuyLevel      = 55.0;
input double   InpRSISellLevel     = 45.0;

//--- Protective stops
input int      InpSLPoints         = 800;
input int      InpTPPoints         = 250;       // 0 = no TP

//--- Break-even & trailing
input int      InpBreakEvenStart   = 250;       // points in profit before BE
input int      InpBreakEvenOffset  = 30;        // points locked beyond entry
input int      InpTrailStart       = 350;       // start trailing after this profit
input int      InpTrailDistance    = 220;
input int      InpTrailStep        = 50;

//--- Trade filters
input double   InpMaxSpreadPoints  = 350;       // block entry if spread larger
input bool     InpUseSessions      = false;
input string   InpSessionStart     = "00:00";   // broker time HH:MM
input string   InpSessionEnd       = "23:59";

//--- Handles
int fastHandle = INVALID_HANDLE;
int slowHandle = INVALID_HANDLE;
int rsiHandle  = INVALID_HANDLE;

double fastBuf[2];
double slowBuf[2];
double rsiBuf[1];

//+------------------------------------------------------------------+
int OnInit()
{
   fastHandle = iMA(_Symbol,_Period,InpFastEMA,0,MODE_EMA,PRICE_CLOSE);
   slowHandle = iMA(_Symbol,_Period,InpSlowEMA,0,MODE_EMA,PRICE_CLOSE);
   rsiHandle  = iRSI(_Symbol,_Period,InpRSIPeriod,PRICE_CLOSE);

   if(fastHandle==INVALID_HANDLE || slowHandle==INVALID_HANDLE || rsiHandle==INVALID_HANDLE)
   {
      Print("[EA] Indicator handle error");
      return INIT_FAILED;
   }

   ArraySetAsSeries(fastBuf,true);
   ArraySetAsSeries(slowBuf,true);
   ArraySetAsSeries(rsiBuf,true);
   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   if(fastHandle!=INVALID_HANDLE) IndicatorRelease(fastHandle);
   if(slowHandle!=INVALID_HANDLE) IndicatorRelease(slowHandle);
   if(rsiHandle!=INVALID_HANDLE)  IndicatorRelease(rsiHandle);
}

//+------------------------------------------------------------------+
void OnTick()
{
   if(!SymbolInfoInteger(_Symbol,SYMBOL_TRADE_ALLOWED))
      return;

   if(InpUseSessions && !IsWithinSession())
      return;

   double spreadPoints = (SymbolInfoDouble(_Symbol,SYMBOL_ASK) - SymbolInfoDouble(_Symbol,SYMBOL_BID))/_Point;
   if(spreadPoints > InpMaxSpreadPoints)
      return;

   if(CopyBuffer(fastHandle,0,0,2,fastBuf)<=0) return;
   if(CopyBuffer(slowHandle,0,0,2,slowBuf)<=0) return;
   if(CopyBuffer(rsiHandle,0,0,1,rsiBuf)<=0)   return;

   ManagePositions();

   if(!CanOpenNewPosition())
      return;

   bool buySignal  = (fastBuf[1] < slowBuf[1] && fastBuf[0] > slowBuf[0] && rsiBuf[0] >= InpRSIBuyLevel);
   bool sellSignal = (fastBuf[1] > slowBuf[1] && fastBuf[0] < slowBuf[0] && rsiBuf[0] <= InpRSISellLevel);

   if(buySignal)
      OpenTrade(ORDER_TYPE_BUY);
   else if(sellSignal)
      OpenTrade(ORDER_TYPE_SELL);
}

//+------------------------------------------------------------------+
void OpenTrade(ENUM_ORDER_TYPE type)
{
   double price = (type==ORDER_TYPE_BUY) ? SymbolInfoDouble(_Symbol,SYMBOL_ASK)
                                         : SymbolInfoDouble(_Symbol,SYMBOL_BID);

   double sl = 0.0;
   double tp = 0.0;

   if(InpSLPoints>0)
   {
      if(type==ORDER_TYPE_BUY)
         sl = NormalizeDouble(price - InpSLPoints*_Point,_Digits);
      else
         sl = NormalizeDouble(price + InpSLPoints*_Point,_Digits);
   }

   if(InpTPPoints>0)
   {
      if(type==ORDER_TYPE_BUY)
         tp = NormalizeDouble(price + InpTPPoints*_Point,_Digits);
      else
         tp = NormalizeDouble(price - InpTPPoints*_Point,_Digits);
   }

   double lot = AdjustLotSize();
   if(lot<=0)
      return;

   bool result = false;
   if(type==ORDER_TYPE_BUY)
      result = trade.Buy(lot,_Symbol,price,sl,tp);
   else
      result = trade.Sell(lot,_Symbol,price,sl,tp);

   if(!result)
      Print("[EA] Order send error: ",GetLastError());
}

//+------------------------------------------------------------------+
bool CanOpenNewPosition()
{
   double totalLots = 0.0;
   int count = 0;
   for(int i=0;i<PositionsTotal();i++)
   {
      if(!PositionGetSymbol(i)) continue;
      if(PositionGetString(POSITION_SYMBOL)!=_Symbol) continue;
      totalLots += PositionGetDouble(POSITION_VOLUME);
      count++;
   }

   if(count >= InpMaxPositions)
      return false;

   if(totalLots >= InpMaxTotalLots)
      return false;

   return true;
}

//+------------------------------------------------------------------+
double AdjustLotSize()
{
   double totalLots = 0.0;
   for(int i=0;i<PositionsTotal();i++)
   {
      if(!PositionGetSymbol(i)) continue;
      if(PositionGetString(POSITION_SYMBOL)!=_Symbol) continue;
      totalLots += PositionGetDouble(POSITION_VOLUME);
   }

   double remaining = InpMaxTotalLots - totalLots;
   if(remaining <= 0.0)
      return 0.0;

   double lotStep = SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP);
   double minLot  = SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN);
   double lot     = MathMin(InpLotPerTrade,remaining);

   lot = MathMax(minLot,lot);
   lot = MathFloor(lot/lotStep)*lotStep;
   lot = NormalizeDouble(lot,2);
   return lot;
}

//+------------------------------------------------------------------+
void ManagePositions()
{
   double bid = SymbolInfoDouble(_Symbol,SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol,SYMBOL_ASK);

   for(int i=PositionsTotal()-1;i>=0;i--)
   {
      if(!PositionGetSymbol(i)) continue;
      if(PositionGetString(POSITION_SYMBOL)!=_Symbol) continue;

      ulong  ticket     = PositionGetInteger(POSITION_TICKET);
      double openPrice  = PositionGetDouble(POSITION_PRICE_OPEN);
      double sl         = PositionGetDouble(POSITION_SL);
      long   type       = PositionGetInteger(POSITION_TYPE);

      if(type==POSITION_TYPE_BUY)
      {
         double profitPoints = (bid - openPrice)/_Point;
         if(profitPoints >= InpBreakEvenStart && InpBreakEvenStart>0)
         {
            double beSL = NormalizeDouble(openPrice + InpBreakEvenOffset*_Point,_Digits);
            if(sl < beSL)
               trade.PositionModify(ticket,beSL,PositionGetDouble(POSITION_TP));
         }

         if(profitPoints >= InpTrailStart && InpTrailStart>0)
         {
            double trailSL = NormalizeDouble(bid - InpTrailDistance*_Point,_Digits);
            if(sl==0 || trailSL - sl >= InpTrailStep*_Point)
               trade.PositionModify(ticket,trailSL,PositionGetDouble(POSITION_TP));
         }
      }
      else if(type==POSITION_TYPE_SELL)
      {
         double profitPoints = (openPrice - ask)/_Point;
         if(profitPoints >= InpBreakEvenStart && InpBreakEvenStart>0)
         {
            double beSL = NormalizeDouble(openPrice - InpBreakEvenOffset*_Point,_Digits);
            if(sl==0 || sl > beSL)
               trade.PositionModify(ticket,beSL,PositionGetDouble(POSITION_TP));
         }

         if(profitPoints >= InpTrailStart && InpTrailStart>0)
         {
            double trailSL = NormalizeDouble(ask + InpTrailDistance*_Point,_Digits);
            if(sl==0 || sl - trailSL >= InpTrailStep*_Point)
               trade.PositionModify(ticket,trailSL,PositionGetDouble(POSITION_TP));
         }
      }
   }
}

//+------------------------------------------------------------------+
bool PositionGetSymbol(int index)
{
   if(!PositionSelectByIndex(index))
      return false;
   return true;
}

//+------------------------------------------------------------------+
bool IsWithinSession()
{
   datetime cur = TimeCurrent();
   int startMin = ParseSessionMinutes(InpSessionStart);
   int endMin   = ParseSessionMinutes(InpSessionEnd);
   int curMin   = TimeHour(cur)*60 + TimeMinute(cur);

   if(startMin==endMin)
      return true; // entire day

   if(startMin < endMin)
      return (curMin >= startMin && curMin <= endMin);

   // Session crosses midnight
   return (curMin >= startMin || curMin <= endMin);
}

//+------------------------------------------------------------------+
int ParseSessionMinutes(string hhmm)
{
   int h = 0, m = 0;
   if(StringLen(hhmm)!=5 || StringSubstr(hhmm,2,1) != ":")
      return 0;
   h = (int)StringToInteger(StringSubstr(hhmm,0,2));
   m = (int)StringToInteger(StringSubstr(hhmm,3,2));
   h = MathMax(0,MathMin(23,h));
   m = MathMax(0,MathMin(59,m));
   return h*60 + m;
}
