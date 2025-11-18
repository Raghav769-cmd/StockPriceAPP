import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Button } from './ui/button';

const socket = io('http://localhost:5000'); // Backend URL

function StockList() {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newSymbol, setNewSymbol] = useState('');

  // Fetch stocks from backend
  const fetchStocks = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/stocks');
      setStocks(response.data);
    } catch (error) {
      console.error('Error fetching stocks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add a new stock
  const addStock = async () => {
    if (!newSymbol.trim()) return;
    try {
      await axios.post('http://localhost:5000/api/stocks', { symbol: newSymbol.toUpperCase() });
      setNewSymbol('');
      fetchStocks(); // Refresh list
    } catch (error) {
      console.error('Error adding stock:', error);
    }
  };

  // Listen for realtime updates
  useEffect(() => {
    socket.on('stockUpdates', (updates) => {
      console.log('Received updates:', updates);
      // Update stocks with new data
      setStocks((prevStocks) => {
        const updatedStocks = [...prevStocks];
        updates.forEach((update) => {
          const index = updatedStocks.findIndex((stock) => stock.symbol === update.symbol);
          if (index !== -1) {
            updatedStocks[index] = { 
              ...updatedStocks[index], 
              price: update.price, 
              change_percent: update.changePercent,
              open: update.open,
              high: update.high,
              low: update.low,
              volume: update.volume
            };
          }
        });
        return updatedStocks;
      });
    });

    return () => {
      socket.off('stockUpdates');
    };
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchStocks();
  }, []);

  if (loading) {
    return <div className="text-center">Loading stocks...</div>;
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Stock Market Dashboard</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex gap-2">
          <input
            type="text"
            placeholder="Enter stock symbol (e.g., AAPL)"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            className="flex-1 px-3 py-2 border rounded"
          />
          <Button onClick={addStock}>Add Stock</Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Symbol</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Country</TableHead>
              <TableHead>Exchange</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Change %</TableHead>
              <TableHead>Open</TableHead>
              <TableHead>High</TableHead>
              <TableHead>Low</TableHead>
              <TableHead>Volume</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stocks.map((stock) => (
              <TableRow key={stock.id}>
                <TableCell>{stock.symbol}</TableCell>
                <TableCell>{stock.name || 'N/A'}</TableCell>
                <TableCell>{stock.country || 'N/A'}</TableCell>
                <TableCell>{stock.exchange || 'N/A'}</TableCell>
                <TableCell>${parseFloat(stock.price)?.toFixed(2) || 'N/A'}</TableCell>
                <TableCell className={parseFloat(stock.change_percent) >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {parseFloat(stock.change_percent)?.toFixed(2)}%
                </TableCell>
                <TableCell>${parseFloat(stock.open)?.toFixed(2) || 'N/A'}</TableCell>
                <TableCell>${parseFloat(stock.high)?.toFixed(2) || 'N/A'}</TableCell>
                <TableCell>${parseFloat(stock.low)?.toFixed(2) || 'N/A'}</TableCell>
                <TableCell>{stock.volume ? stock.volume.toLocaleString() : 'N/A'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default StockList;