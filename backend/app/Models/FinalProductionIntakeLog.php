<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinalProductionIntakeLog extends Model
{
    protected $fillable = ['final_item_id', 'handler_id', 'quantity', 'system_user_id'];

    // Relationships - Reports හදද්දී Name/Item Details ලේසියෙන්ම ඇදගන්න
    public function item()
    {
        return $this->belongsTo(FinalItem::class, 'final_item_id');
    }

    public function handler()
    {
        return $this->belongsTo(ProductionHandler::class, 'handler_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'system_user_id');
    }
}