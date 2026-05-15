from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from database import get_db
from auth import get_current_user
from ai_engine import fetch_and_analyze_stock
from bson import ObjectId
from datetime import datetime
from typing import Optional

router = APIRouter()

class AddToPortfolio(BaseModel):
    symbol: str
    quantity: float
    buy_price: float
    notes: Optional[str] = None

class UpdatePortfolioItem(BaseModel):
    quantity: Optional[float] = None
    buy_price: Optional[float] = None
    notes: Optional[str] = None

@router.post("/portfolio/add")
async def add_to_portfolio(item: AddToPortfolio, current_user: dict = Depends(get_current_user)):
    """Add stock to portfolio"""
    db = get_db()
    symbol = item.symbol.upper()
    user_id = str(current_user["_id"])
    
    # Verify stock exists
    stock_data = await db.stocks.find_one({"symbol": symbol})
    if not stock_data:
        stock_data = await fetch_and_analyze_stock(symbol)
        if not stock_data:
            raise HTTPException(status_code=404, detail=f"Stock {symbol} not found")
        await db.stocks.update_one({"symbol": symbol}, {"$set": stock_data}, upsert=True)
    
    # Check if already in portfolio
    existing = await db.portfolio.find_one({"user_id": user_id, "symbol": symbol})
    if existing:
        raise HTTPException(status_code=400, detail=f"{symbol} already in portfolio. Use update endpoint.")
    
    portfolio_item = {
        "user_id": user_id,
        "symbol": symbol,
        "quantity": item.quantity,
        "buy_price": item.buy_price,
        "notes": item.notes,
        "added_at": datetime.utcnow()
    }
    
    await db.portfolio.insert_one(portfolio_item)
    portfolio_item["id"] = str(portfolio_item.pop("_id"))
    return {"message": f"{symbol} added to portfolio", "item": portfolio_item}

@router.get("/portfolio")
async def get_portfolio(current_user: dict = Depends(get_current_user)):
    """Get user portfolio with current prices and P&L"""
    db = get_db()
    user_id = str(current_user["_id"])
    
    items = await db.portfolio.find({"user_id": user_id}).to_list(100)
    
    portfolio = []
    total_invested = 0
    total_current_value = 0
    
    for item in items:
        symbol = item["symbol"]
        stock = await db.stocks.find_one({"symbol": symbol})
        
        if not stock:
            stock = await fetch_and_analyze_stock(symbol)
            if stock:
                await db.stocks.update_one({"symbol": symbol}, {"$set": stock}, upsert=True)
        
        current_price = stock["current_price"] if stock else item["buy_price"]
        quantity = item["quantity"]
        buy_price = item["buy_price"]
        
        invested = quantity * buy_price
        current_value = quantity * current_price
        pnl = current_value - invested
        pnl_pct = ((current_price - buy_price) / buy_price) * 100
        
        total_invested += invested
        total_current_value += current_value
        
        added_at = item.get("added_at")
        if isinstance(added_at, datetime):
            added_at = added_at.isoformat()
        portfolio.append({
            "id": str(item["_id"]),
            "symbol": symbol,
            "name": stock.get("name", symbol) if stock else symbol,
            "quantity": quantity,
            "buy_price": buy_price,
            "current_price": current_price,
            "invested": round(invested, 2),
            "current_value": round(current_value, 2),
            "pnl": round(pnl, 2),
            "pnl_pct": round(pnl_pct, 2),
            "signal": stock.get("signal", "HOLD") if stock else "HOLD",
            "confidence": stock.get("confidence", 50) if stock else 50,
            "notes": item.get("notes"),
            "added_at": added_at
        })
    
    total_pnl = total_current_value - total_invested
    total_pnl_pct = ((total_current_value - total_invested) / total_invested * 100) if total_invested > 0 else 0
    
    return {
        "portfolio": portfolio,
        "summary": {
            "total_invested": round(total_invested, 2),
            "total_current_value": round(total_current_value, 2),
            "total_pnl": round(total_pnl, 2),
            "total_pnl_pct": round(total_pnl_pct, 2),
            "total_stocks": len(portfolio)
        }
    }

@router.delete("/portfolio/{symbol}")
async def remove_from_portfolio(symbol: str, current_user: dict = Depends(get_current_user)):
    """Remove stock from portfolio"""
    db = get_db()
    user_id = str(current_user["_id"])
    symbol = symbol.upper()
    
    result = await db.portfolio.delete_one({"user_id": user_id, "symbol": symbol})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail=f"{symbol} not found in portfolio")
    
    return {"message": f"{symbol} removed from portfolio"}

@router.put("/portfolio/{symbol}")
async def update_portfolio(symbol: str, update: UpdatePortfolioItem, current_user: dict = Depends(get_current_user)):
    """Update portfolio item"""
    db = get_db()
    user_id = str(current_user["_id"])
    symbol = symbol.upper()
    
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.portfolio.update_one(
        {"user_id": user_id, "symbol": symbol},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail=f"{symbol} not in portfolio")
    
    return {"message": f"{symbol} updated successfully"}
