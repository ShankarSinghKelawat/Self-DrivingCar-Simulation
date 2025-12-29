class Car{
    constructor(x, y, width, height,character,maxSpeed=3,colour="red"){
        this.x=x;
        this.y=y;
        this.width=width;
        this.height=height;
        this.speed=0;
        this.accelerate=0.3;
        this.maxSpeed=maxSpeed;
        this.friction=0.05;
        this.angle=0;
        this.damage=false;

        this.useBrain=character=="AI";

        if(character!="NPC"){
            this.sensor=new Sensor(this);
            this.brain = new NeuralNetwork(
                [this.sensor.rayCount,6,4]
            );
        }
        this.controls=new Controls(character);
        this.img=new Image();
        this.img.src="car.png"

        this.mask=document.createElement("canvas");
        this.mask.width=width;
        this.mask.height=height;

        const maskCtx=this.mask.getContext("2d");
        this.img.onload=()=>{
            maskCtx.fillStyle=colour;
            maskCtx.rect(0,0,this.width,this.height);
            maskCtx.fill();

            maskCtx.globalCompositeOperation="destination-atop";
            maskCtx.drawImage(this.img,0,0,this.width,this.height);
        }

    }

        update(roadBorders,traffic,canvas){
            if(!this.damage){
            this.#move();
            this.polygon = this.#createPolygon();
            this.damage=this.#assessDamaged(roadBorders,traffic,canvas);
            }
            if(this.sensor){
                this.sensor.update(roadBorders,traffic);
                const offsets=this.sensor.readings.map(
                    s=>s==null?0:1-s.offset
                );
                const outputs=NeuralNetwork.feedForward(offsets,this.brain);

                if(this.useBrain){
                    this.controls.forward=outputs[0];
                    this.controls.left=outputs[1];
                    this.controls.right=outputs[2];
                    this.controls.reverse=outputs[3];
                }
            }
        }

        #assessDamaged(roadBorders,traffic){
            for(let i=0; i<roadBorders.length; i++){
                if(polysInstersect(this.polygon,roadBorders[i])){
                    return true;
                }
            }

            for(let i=0; i<traffic.length; i++){
                if(polysInstersect(this.polygon,traffic[i].polygon)){
                    return true;
                }
            }
            return false;
        }
        #createPolygon(){
            //creating corners or points of cars 
            const points=[];
            const rad = Math.hypot(this.width,this.height)/2;
            const alpha = Math.atan2(this.width,this.height);
            points.push({
                x:this.x-Math.sin(this.angle-alpha)*rad,
                y:this.y-Math.cos(this.angle-alpha)*rad,
            });
            points.push({
                x:this.x-Math.sin(this.angle+alpha)*rad,
                y:this.y-Math.cos(this.angle+alpha)*rad,
            });
            points.push({
                x:this.x-Math.sin(Math.PI+this.angle-alpha)*rad,
                y:this.y-Math.cos(Math.PI+this.angle-alpha)*rad,
            });
            points.push({
                x:this.x-Math.sin(Math.PI+this.angle+alpha)*rad,
                y:this.y-Math.cos(Math.PI+this.angle+alpha)*rad,
            });
            return points;
        }
        #move(){
            //Forward and backward movement
            if(this.controls.forward){
                this.speed+=this.accelerate;
            }
            if(this.controls.reverse){
                this.speed-=this.accelerate;
            }

            if(this.speed>this.maxSpeed){
                this.speed=this.maxSpeed;
            }
            if(this.speed<-this.maxSpeed/2){
                this.speed=-this.maxSpeed/2;
            }

            if(this.speed>0){
                this.speed-=this.friction;
            }
            if(this.speed<0){
                this.speed+=this.friction;
            }
            if(Math.abs(this.speed)<this.friction){
                this.speed=0;
            }

            //left and right movement
            if(this.speed!=0){
                const flip=this.speed>0?1:-1;
                 if(this.controls.left){
                this.angle+=0.03*flip;
                }
                if(this.controls.right){
                    this.angle-=0.03*flip;
                }
            }

            this.x-=Math.sin(this.angle)*this.speed;
            this.y-=Math.cos(this.angle)*this.speed;
        }

    draw(ctx,drawSensor=false){
        if(this.sensor && drawSensor){
            this.sensor.draw(ctx);
        }
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(-this.angle);
        if(!this.damage){
            ctx.drawImage(this.mask,
            -this.width/2,
            -this.height/2,
            this.width,
            this.height
        );
        ctx.globalCompositeOperation="multiply";

        }
        ctx.drawImage(this.img,
            -this.width/2,
            -this.height/2,
            this.width,
            this.height
        );
        ctx.restore();
    }
}